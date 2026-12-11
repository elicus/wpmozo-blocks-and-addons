<?php
/**
 * Pattern Library service.
 *
 * Builds the source registry lazily (only when a library request needs it),
 * analyses pattern content, and decides availability per user on the server.
 * See docs/pattern-library/architecture.md.
 *
 * @link       https://elicus.com
 * @since      n.e.x.t
 * @package    WPMozo_Blocks_And_Addons
 * @subpackage WPMozo_Blocks_And_Addons/includes/library
 */

// If this file is called directly, abort.
if ( ! defined( 'WPINC' ) ) {
	die;
}

/**
 * Pattern Library service.
 *
 * @since n.e.x.t
 */
final class Mozo_Bna_Library {

	/**
	 * Version of the `library` integration feature.
	 *
	 * @var int
	 */
	const FEATURE_VERSION = 1;

	/**
	 * Lifetime of the cached content analysis.
	 *
	 * @var int
	 */
	const CACHE_TTL = WEEK_IN_SECONDS;

	/**
	 * Id of the Pro source. Pro registers it; without Pro, Lite registers a teaser under the same id.
	 *
	 * @var string
	 */
	const PRO_SOURCE = 'pro';

	/**
	 * Entitlement states a premium source may report. Only `entitled` allows inserting. The `pro_*`
	 * states come only from Lite's teaser source (register_pro_teaser()).
	 *
	 * @var string[]
	 */
	const ENTITLEMENT_STATES = array( 'entitled', 'license_inactive', 'license_expired', 'license_revoked', 'pro_missing', 'pro_inactive', 'pro_outdated' );

	/**
	 * Order of availability reasons, most actionable first: the first reason is the one a card shows.
	 * A code that isn't listed sorts last. `pro_outdated` without a version is the teaser's state (a
	 * Pro without a library source) and sorts with the other Pro states; with a version it is a
	 * pattern's Pro requirement and sorts after the licence states, because an unlicensed site can't
	 * download Pro updates anyway.
	 *
	 * @var string[]
	 */
	const REASON_ORDER = array(
		'pro_missing',
		'pro_inactive',
		'pro_outdated',
		'license_inactive',
		'license_expired',
		'license_revoked',
		'entitlement_unavailable',
		'pro_outdated:',
		'lite_outdated',
		'block_disabled',
		'block_missing',
		'plugin_missing',
		'wp_outdated',
		'role_unfiltered_html',
		'invalid_content',
	);

	/**
	 * The single instance.
	 *
	 * @var Mozo_Bna_Library|null
	 */
	private static $instance = null;

	/**
	 * Registry, built on first use.
	 *
	 * @var Mozo_Bna_Library_Registry|null
	 */
	private $registry = null;

	/**
	 * Resolver.
	 *
	 * @var Mozo_Bna_Library_Resolver|null
	 */
	private $resolver = null;

	/**
	 * Validator.
	 *
	 * @var Mozo_Bna_Library_Validator|null
	 */
	private $validator = null;

	/**
	 * Analysis cache per source: [ source => [ 'key' => string, 'items' => array, 'dirty' => bool ] ].
	 *
	 * @var array
	 */
	private $analysis = array();

	/**
	 * Entitlement state per source for the current request.
	 *
	 * @var array
	 */
	private $entitlements = array();

	/**
	 * Everything outside a source that its cached analysis depends on, built once per request.
	 *
	 * @var string|null
	 */
	private $environment = null;

	/**
	 * Whether the `pro` source is Lite's teaser rather than Pro's own source.
	 *
	 * @var bool
	 */
	private $pro_teaser = false;

	/**
	 * Main instance.
	 *
	 * @return Mozo_Bna_Library
	 */
	public static function instance() {
		if ( null === self::$instance ) {
			self::$instance = new self();
		}
		return self::$instance;
	}

	/**
	 * Hook the REST routes. Nothing else runs until a library request arrives.
	 */
	public function init_hooks() {
		add_action( 'rest_api_init', array( new Mozo_Bna_Library_Rest( $this ), 'register_routes' ) );
		( new Mozo_Bna_Library_Preview( $this ) )->register();
	}

	/**
	 * Whether an administrator has switched the library off (default: on).
	 *
	 * @return bool
	 */
	public static function is_enabled() {
		$options = Mozo_Bna_Blocks_And_Addons::get_plugin_options();
		return ! ( is_array( $options ) && isset( $options['wpmozo_pattern_library'] ) && 'off' === $options['wpmozo_pattern_library'] );
	}

	/**
	 * Capability needed to use the library.
	 *
	 * @return string
	 */
	public static function capability() {
		/**
		 * Filters the capability needed to browse and insert library patterns.
		 *
		 * @since n.e.x.t
		 * @param string $capability Default 'edit_posts'.
		 */
		$capability = apply_filters( 'wpmozo_bna_library_capability', 'edit_posts' );
		return is_string( $capability ) && '' !== $capability ? $capability : 'edit_posts';
	}

	/**
	 * The registry, with Lite's own source and every add-on source registered.
	 *
	 * @return Mozo_Bna_Library_Registry
	 */
	public function registry() {
		if ( null === $this->registry ) {
			$this->registry = new Mozo_Bna_Library_Registry();
			$this->register_lite_source( $this->registry );

			/**
			 * Fires when the Pattern Library needs its sources (only on library requests).
			 *
			 * Add-ons call $registry->register_source(). See registry-and-contract.md.
			 *
			 * @since n.e.x.t
			 * @param Mozo_Bna_Library_Registry $registry Source registry.
			 */
			do_action( 'wpmozo_bna_library_register_sources', $this->registry );

			// No Pro source (Pro missing, inactive or too old): list Pro patterns as locked previews.
			if ( null === $this->registry->get_source( self::PRO_SOURCE ) ) {
				$this->register_pro_teaser( $this->registry );
				$this->pro_teaser = null !== $this->registry->get_source( self::PRO_SOURCE );
			}
		}
		return $this->registry;
	}

	/**
	 * Whether the `pro` source is Lite's teaser (no Pro source registered).
	 *
	 * @return bool
	 */
	public function is_pro_teaser() {
		$this->registry();
		return $this->pro_teaser;
	}

	/**
	 * The resolver.
	 *
	 * @return Mozo_Bna_Library_Resolver
	 */
	public function resolver() {
		if ( null === $this->resolver ) {
			$this->resolver = new Mozo_Bna_Library_Resolver( $this->registry() );
		}
		return $this->resolver;
	}

	/**
	 * The validator.
	 *
	 * @return Mozo_Bna_Library_Validator
	 */
	public function validator() {
		if ( null === $this->validator ) {
			$this->validator = new Mozo_Bna_Library_Validator();
		}
		return $this->validator;
	}

	/**
	 * Content analysis of one pattern (validation after token resolution), cached
	 * per source until anything it depends on changes (see load_analysis_cache()).
	 *
	 * @param array $pattern Pattern metadata.
	 * @param bool  $fresh   Analyse again even when a cached result exists (the content route).
	 * @return array Validator result, plus 'errors' for token problems and 'lite_outdated'.
	 */
	public function analyse( $pattern, $fresh = false ) {
		$source = $pattern['source'];
		// A premium pattern the site isn't entitled to is not fetched (the CDN refuses it) and not
		// cached, so it is analysed as soon as a licence is activated. Its card shows as locked anyway.
		$data = $this->registry()->get_source( $source );
		if ( 'pro' === $pattern['access'] && $data && ! empty( $data['remote'] ) && ! $this->is_entitled( $this->entitlement( $source ) ) ) {
			// Nothing to check yet: the catalog's declared blocks stand in, with no errors to report.
			$result           = $this->validator()->validate( '' );
			$result['errors'] = array();
			$result['valid']  = true;
			$result['blocks'] = $pattern['blocks'];
			return $result;
		}
		$this->load_analysis_cache( $source );
		$mtime = $this->registry()->get_content_mtime( $source, $pattern['slug'] );
		$items = $this->analysis[ $source ]['items'];
		if ( ! $fresh && isset( $items[ $pattern['slug'] ] ) && $items[ $pattern['slug'] ]['revision'] === $pattern['revision'] && $items[ $pattern['slug'] ]['mtime'] === $mtime ) {
			return $items[ $pattern['slug'] ]['result'];
		}

		$content = $this->resolved_content( $pattern );
		if ( is_wp_error( $content ) ) {
			$result           = $this->validator()->validate( '' );
			$result['errors'] = array( $content->get_error_code() );
			// A key missing from Lite's maps, used by another source: an older Lite, fixed by updating it.
			$data = $content->get_error_data();
			if ( 'wpmozo_library_unknown_token' === $content->get_error_code() && is_array( $data ) && isset( $data['source'] ) && 'lite' === $data['source'] && 'lite' !== $source ) {
				$result['lite_outdated'] = true;
			}
		} else {
			$result = $this->validator()->validate( $content );
			// The blocks declared in pattern.xml must be exactly the blocks the content uses, so the
			// metadata can be trusted for compatibility checks (and, later, before a remote download).
			if ( $result['blocks'] !== $pattern['blocks'] ) {
				$result['errors'][] = 'blocks_mismatch';
				$result['valid']    = false;
			}
		}

		$this->analysis[ $source ]['items'][ $pattern['slug'] ] = array(
			'revision' => $pattern['revision'],
			'mtime'    => $mtime,
			'result'   => $result,
		);
		$this->analysis[ $source ]['dirty']                     = true;
		return $result;
	}

	/**
	 * Save analysis caches that changed during this request.
	 */
	public function save_analysis_cache() {
		foreach ( $this->analysis as $source => $cache ) {
			if ( $cache['dirty'] ) {
				set_transient( $cache['key'], $cache['items'], self::CACHE_TTL );
				$this->analysis[ $source ]['dirty'] = false;
			}
		}
	}

	/**
	 * Pattern content with tokens resolved.
	 *
	 * @param array         $pattern Pattern metadata.
	 * @param callable|null $media   Optional media callback (see Mozo_Bna_Library_Resolver::resolve_tokens()).
	 * @return string|WP_Error
	 */
	public function resolved_content( $pattern, $media = null ) {
		$content = $this->registry()->get_content( $pattern['source'], $pattern['slug'] );
		if ( is_wp_error( $content ) ) {
			return $content;
		}
		return $this->resolver()->resolve_tokens( $content, $media );
	}

	/**
	 * Availability of a pattern for the current user, decided on the server.
	 *
	 * @param array $pattern  Pattern metadata.
	 * @param array $analysis Content analysis.
	 * @return array { state: 'available'|'locked'|'unavailable', reasons: string[] }
	 */
	public function availability( $pattern, $analysis ) {
		$reasons = array();
		$locked  = false;

		if ( 'pro' === $pattern['access'] ) {
			$entitlement = $this->entitlement( $pattern['source'] );
			if ( ! $this->is_entitled( $entitlement ) ) {
				$locked    = true;
				$reasons[] = $entitlement['state'];
			}
		}
		$teaser = $locked && 0 === strpos( $reasons[0], 'pro_' );

		$requires = $pattern['requires'];
		if ( '' !== $requires['lite'] && ! self::satisfies( WPMOZO_BNA_VERSION, $requires['lite'] ) ) {
			$reasons[] = 'lite_outdated' . self::version_detail( $requires['lite'] );
		} elseif ( ! empty( $analysis['lite_outdated'] ) || ! empty( $requires['unknown'] ) ) {
			// A Lite map key or a requirement this version doesn't know: a newer Lite has it.
			$reasons[] = 'lite_outdated';
		} elseif ( ! $analysis['valid'] ) {
			$reasons[] = 'invalid_content';
		}
		// Only with Pro active: without it the teaser's state already says what to do.
		if ( '' !== $requires['pro'] && defined( 'WPMOZO_BNA_PRO_VERSION' ) && ! $teaser && ! self::satisfies( WPMOZO_BNA_PRO_VERSION, $requires['pro'] ) ) {
			$reasons[] = 'pro_outdated' . self::version_detail( $requires['pro'] );
		}

		$disabled = array();
		foreach ( array_filter( Mozo_Bna_Blocks_And_Addons::get_deactivate_blocks() ) as $slug ) {
			$disabled[ 'wpmozo/' . $slug ] = true;
		}
		$block_registry = WP_Block_Type_Registry::get_instance();
		foreach ( $analysis['blocks'] as $name ) {
			if ( isset( $disabled[ $name ] ) ) {
				$reasons[] = 'block_disabled:' . $name;
			} elseif ( ! $teaser && ! $block_registry->is_registered( $name ) ) {
				// Skipped on the teaser: Pro's blocks are missing because Pro is, which its state says.
				$reasons[] = 'block_missing:' . $name;
			}
		}

		foreach ( $requires['plugins'] as $plugin => $constraint ) {
			if ( ! $this->plugin_available( $plugin, $constraint ) ) {
				$reasons[] = 'plugin_missing:' . $plugin;
			}
		}
		if ( '' !== $requires['wp'] && ! self::satisfies( get_bloginfo( 'version' ), $requires['wp'] ) ) {
			$reasons[] = 'wp_outdated';
		}

		if ( $analysis['requires_unfiltered_html'] && ! current_user_can( 'unfiltered_html' ) ) {
			$reasons[] = 'role_unfiltered_html';
		}

		if ( $locked ) {
			$state = 'locked';
		} elseif ( ! empty( $reasons ) ) {
			$state = 'unavailable';
		} else {
			$state = 'available';
		}

		return array(
			'state'   => $state,
			'reasons' => self::sort_reasons( $reasons ),
		);
	}

	/**
	 * Reasons in REASON_ORDER, keeping the original order within one rank.
	 *
	 * @param string[] $reasons Reason codes.
	 * @return string[]
	 */
	public static function sort_reasons( $reasons ) {
		$ranked = array();
		foreach ( array_values( $reasons ) as $index => $reason ) {
			$colon = strpos( $reason, ':' );
			$code  = false === $colon ? $reason : substr( $reason, 0, $colon );
			$rank  = array_search( false === $colon ? $code : $code . ':', self::REASON_ORDER, true );
			if ( false === $rank ) {
				$rank = array_search( $code, self::REASON_ORDER, true );
			}
			$ranked[] = array( false === $rank ? count( self::REASON_ORDER ) : $rank, $index, $reason );
		}
		sort( $ranked );
		return array_values( array_unique( array_column( $ranked, 2 ) ) );
	}

	/**
	 * The ":x.y.z" detail of a version reason, from a constraint such as "1.11.0" or ">=1.11.0".
	 *
	 * @param string $constraint Constraint.
	 * @return string Empty when the constraint holds no plain version.
	 */
	private static function version_detail( $constraint ) {
		return preg_match( '/(\d+(?:\.\d+){0,2})\s*$/', $constraint, $match ) ? ':' . $match[1] : '';
	}

	/**
	 * Entitlement state of a premium source for the current user, asked once per request.
	 *
	 * Fails closed: a missing callback, an exception or an unknown answer locks the source.
	 * Any other key in the answer (such as a `cutoff` date from an older add-on) is ignored.
	 *
	 * @param string $source Source id.
	 * @return array { state: string, manage: bool }
	 */
	public function entitlement( $source ) {
		if ( isset( $this->entitlements[ $source ] ) ) {
			return $this->entitlements[ $source ];
		}
		$state = array(
			'state'  => 'entitlement_unavailable',
			'manage' => false,
		);
		$data  = $this->registry()->get_source( $source );
		if ( null !== $data && is_callable( $data['entitlement'] ) ) {
			try {
				$answer = call_user_func( $data['entitlement'], array( 'user_id' => get_current_user_id() ) );
			} catch ( Throwable $e ) {
				$answer = null;
			}
			if ( is_array( $answer ) && isset( $answer['state'] ) && in_array( $answer['state'], self::ENTITLEMENT_STATES, true ) ) {
				$state = array(
					'state'  => $answer['state'],
					'manage' => ! empty( $answer['manage'] ),
				);
			}
		}
		$this->entitlements[ $source ] = $state;
		return $state;
	}

	/**
	 * Whether a premium source allows inserting its patterns (PL-D34): only `entitled` does.
	 * Every other state locks every pattern of the source, whatever the pattern's `published`
	 * date. Previews are not affected (the catalog lists locked patterns with their images).
	 *
	 * @param array $entitlement Entitlement state.
	 * @return bool
	 */
	private function is_entitled( $entitlement ) {
		return 'entitled' === $entitlement['state'];
	}

	/**
	 * Whether a required plugin is available. Unknown plugins count as missing.
	 *
	 * @param string $plugin     Plugin key.
	 * @param string $constraint Version constraint such as ">=8.0", or empty.
	 * @return bool
	 */
	private function plugin_available( $plugin, $constraint ) {
		if ( 'woocommerce' === $plugin ) {
			if ( ! class_exists( 'WooCommerce' ) ) {
				return false;
			}
			return '' === $constraint || ! defined( 'WC_VERSION' ) || self::satisfies( WC_VERSION, $constraint );
		}
		return false;
	}

	/**
	 * Whether a version satisfies a ">=x.y" style constraint (a bare version means >=).
	 *
	 * @param string $version    Installed version.
	 * @param string $constraint Constraint.
	 * @return bool
	 */
	public static function satisfies( $version, $constraint ) {
		if ( ! preg_match( '/^(>=|>|<=|<|=)?\s*(\d+(?:\.\d+){0,2})$/', trim( $constraint ), $match ) ) {
			return false;
		}
		$operator = '' === $match[1] ? '>=' : $match[1];
		return version_compare( $version, $match[2], '=' === $operator ? '==' : $operator );
	}

	/**
	 * Folder name of this plugin on the CDN (wpmozo-cdn/<slug>/): it holds patterns/lite/ and patterns/pro/.
	 *
	 * @var string
	 */
	const CDN_SLUG = 'wpmozo-blocks-and-addons';

	/**
	 * URL of the CDN: the folder whose index.php answers pattern requests and that serves the images.
	 * Defaults to wp-content/wpmozo-cdn/; define WPMOZO_BNA_CDN_URL in wp-config.php to use another.
	 *
	 * @return string URL with trailing slash.
	 */
	public static function cdn_url() {
		return trailingslashit( defined( 'WPMOZO_BNA_CDN_URL' ) ? WPMOZO_BNA_CDN_URL : content_url( 'wpmozo-cdn' ) );
	}

	/**
	 * Register Lite's own source, categories and tags.
	 *
	 * @param Mozo_Bna_Library_Registry $registry Registry.
	 */
	private function register_lite_source( $registry ) {
		$path = WPMOZO_BNA_INC_DIR_PATH . 'library/';
		// Labels are listed for translation tools in data/strings.php.
		// phpcs:disable WordPress.WP.I18n.LowLevelTranslationFunction, WordPress.WP.I18n.NonSingularStringLiteralText
		foreach ( self::read_map( $path . Mozo_Bna_Library_Registry::map_path( 'categories' ) ) as $id => $category ) {
			if ( ! is_array( $category ) || ! isset( $category['label'], $category['order'] ) || ! is_string( $category['label'] ) ) {
				continue;
			}
			$registry->add_category( $id, translate( $category['label'], 'wpmozo-blocks-and-addons' ), 'lite', $category['order'] );
		}
		foreach ( self::read_map( $path . Mozo_Bna_Library_Registry::map_path( 'tags' ) ) as $id => $label ) {
			if ( is_string( $label ) ) {
				$registry->add_tag( $id, translate( $label, 'wpmozo-blocks-and-addons' ) );
			}
		}
		// phpcs:enable
		$registry->register_source(
			'lite',
			array(
				'contract'  => Mozo_Bna_Library_Registry::CONTRACT,
				'label'     => __( 'Free', 'wpmozo-blocks-and-addons' ),
				'version'   => WPMOZO_BNA_VERSION,
				'maps_path' => $path,
				'url'       => self::cdn_url() . self::CDN_SLUG . '/patterns/lite/',
				'remote'    => array(
					'endpoint' => self::cdn_url() . 'index.php',
					'slug'     => self::CDN_SLUG,
					'source'   => 'lite',
				),
				'access'    => 'free',
			)
		);
	}

	/**
	 * Register the Pro catalog as a teaser when Pro registered no source: Pro isn't installed, isn't
	 * active, or is too old to have a library source. The CDN serves the Pro catalog and previews
	 * without a licence, so Lite-only sites see every Pro pattern as a locked card with its preview.
	 * The teaser never fetches content (analyse() skips premium sources that aren't entitled, and the
	 * CDN refuses Pro content without a licence), and its entitlement is never `entitled`.
	 *
	 * @param Mozo_Bna_Library_Registry $registry Registry.
	 */
	private function register_pro_teaser( $registry ) {
		$registry->register_source(
			self::PRO_SOURCE,
			array(
				'contract'    => Mozo_Bna_Library_Registry::CONTRACT,
				'label'       => __( 'Pro', 'wpmozo-blocks-and-addons' ),
				'version'     => '',
				'url'         => self::cdn_url() . self::CDN_SLUG . '/patterns/pro/',
				'remote'      => array(
					'endpoint' => self::cdn_url() . 'index.php',
					'slug'     => self::CDN_SLUG,
					'source'   => self::PRO_SOURCE,
				),
				'access'      => 'pro',
				'entitlement' => array( __CLASS__, 'teaser_entitlement' ),
			)
		);
	}

	/**
	 * Entitlement of the Pro teaser: why this site has no Pro source. `manage` says whether this user
	 * can fix it (install, activate or update plugins).
	 *
	 * @return array { state: string, manage: bool }
	 */
	public static function teaser_entitlement() {
		if ( defined( 'WPMOZO_BNA_PRO_VERSION' ) ) {
			// Active, but registered no source: a Pro from before the library, or one that can't use this Lite.
			return array(
				'state'  => 'pro_outdated',
				'manage' => current_user_can( 'update_plugins' ),
			);
		}
		if ( self::pro_installed() ) {
			return array(
				'state'  => 'pro_inactive',
				'manage' => current_user_can( 'activate_plugins' ),
			);
		}
		return array(
			'state'  => 'pro_missing',
			'manage' => current_user_can( 'install_plugins' ),
		);
	}

	/**
	 * Whether Pro is installed (active or not), found by its file name or text domain so a renamed
	 * plugin folder still counts.
	 *
	 * @return bool
	 */
	public static function pro_installed() {
		if ( ! function_exists( 'get_plugins' ) ) {
			require_once ABSPATH . 'wp-admin/includes/plugin.php';
		}
		foreach ( get_plugins() as $file => $plugin ) {
			if ( 'wpmozo-blocks-and-addons-pro.php' === basename( $file ) || ( isset( $plugin['TextDomain'] ) && 'wpmozo-blocks-and-addons-pro' === $plugin['TextDomain'] ) ) {
				return true;
			}
		}
		return false;
	}

	/**
	 * Load the cached analysis of one source.
	 *
	 * The key holds the source id and the environment (see environment()), so a cached
	 * result is never reused after any input of the analysis changed.
	 *
	 * @param string $source Source id.
	 */
	private function load_analysis_cache( $source ) {
		if ( isset( $this->analysis[ $source ] ) ) {
			return;
		}
		$key                       = 'wpmozo_bna_lib_' . md5( $source . '|' . $this->environment() );
		$items                     = get_transient( $key );
		$this->analysis[ $source ] = array(
			'key'   => $key,
			'items' => is_array( $items ) ? $items : array(),
			'dirty' => false,
		);
	}

	/**
	 * Everything outside a source's own pattern files that the analysis depends on:
	 * - the Lite version and the validator rules version;
	 * - the WordPress version and the HTML allowed for posts (the restricted-HTML check);
	 * - every registered source's version, catalog (the declared blocks are checked against the
	 *   content) and central maps, because a pattern may use another source's map keys (Pro
	 *   patterns use Lite icons).
	 *
	 * @return string
	 */
	private function environment() {
		if ( null === $this->environment ) {
			$parts = array(
				WPMOZO_BNA_VERSION,
				Mozo_Bna_Library_Validator::RULES_VERSION,
				get_bloginfo( 'version' ),
				md5( (string) wp_json_encode( wp_kses_allowed_html( 'post' ) ) ),
			);
			foreach ( $this->registry()->get_sources() as $id => $data ) {
				$parts[] = $id . ':' . $data['version'];
				if ( ! empty( $data['remote'] ) ) {
					// Nothing to stat: a fingerprint of the CDN's catalog and media map stands in for the file times.
					$parts[] = $this->registry()->remote_stamp( $data );
					$files   = array();
					foreach ( array( 'links', 'icons', 'demo-text' ) as $map ) {
						$files[] = Mozo_Bna_Library_Registry::map_file( $data, $map );
					}
				} else {
					$files = array( $data['path'] . Mozo_Bna_Library_Registry::CATALOG_FILE );
					foreach ( array( 'media', 'links', 'icons', 'demo-text' ) as $map ) {
						$files[] = Mozo_Bna_Library_Registry::map_file( $data, $map );
					}
				}
				foreach ( $files as $file ) {
					$parts[] = '' !== $file && is_file( $file ) ? (int) filemtime( $file ) : 0;
				}
			}
			$this->environment = implode( '|', $parts );
		}
		return $this->environment;
	}

	/**
	 * Read one of Lite's JSON maps; an empty array when it is missing or broken.
	 *
	 * @param string $file Absolute path.
	 * @return array
	 */
	private static function read_map( $file ) {
		if ( ! is_file( $file ) ) {
			return array();
		}
		$value = Mozo_Bna_Library_Registry::read_json( $file, Mozo_Bna_Library_Resolver::MAX_MAP_BYTES );
		return is_array( $value ) ? $value : array();
	}
}
