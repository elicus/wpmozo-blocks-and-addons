<?php
/**
 * Version gating and the Pro teaser (PL-D40), tested against a real local WordPress site.
 *
 * Development tool, not shipped. Unlike the Playground suites it needs no download: it boots the
 * given WordPress install from the command line, once per scenario, and drives the library's
 * catalog and content routes in-process.
 *
 * Usage (from the Lite repository root):
 *   php [-d mysqli.default_socket=<socket>] tools/pattern-library/tests/local/version-gating.php \
 *       --wp=<WordPress root> [--cdn=<wpmozo-cdn folder>]
 *
 * - The site needs Lite active and Pro installed (active or not): Pro's state in each scenario is
 *   set in memory, never saved. For a Local (Flywheel) site, pass its MySQL socket with -d.
 * - CDN requests are answered from --cdn (default: <WordPress root>/wp-content/wpmozo-cdn), so the
 *   site's web server need not run. Every other outbound HTTP request is refused.
 * - Requirements are injected into the served catalogs in memory: the CDN files are never changed.
 * - The library's CDN cache is flushed before and after each scenario, so the site keeps the real
 *   catalog. Nothing else is written, apart from the library's own analysis cache.
 *
 * Exit code: 0 every check passed, 1 a check failed, 2 usage or start-up error.
 *
 * @package WPMozo_Blocks_And_Addons
 */

// phpcs:disable WordPress.WP.AlternativeFunctions, WordPress.Security.EscapeOutput, WordPress.PHP.DiscouragedPHPFunctions -- A CLI test tool.

if ( 'cli' !== PHP_SAPI ) {
	exit( 2 );
}

$wpmozo_vg_opts = getopt( '', array( 'wp:', 'cdn:', 'child:' ) );
if ( empty( $wpmozo_vg_opts['wp'] ) || ! is_file( rtrim( $wpmozo_vg_opts['wp'], '/' ) . '/wp-load.php' ) ) {
	fwrite( STDERR, "Usage: php version-gating.php --wp=<WordPress root> [--cdn=<wpmozo-cdn folder>]\n" );
	exit( 2 );
}

/**
 * Scenarios: Pro's state in memory, and what the Pro source must report.
 */
const WPMOZO_VG_SCENARIOS = array(
	'pro-not-installed'   => array(
		'pro'   => 'missing',
		'state' => 'pro_missing',
	),
	'pro-inactive'        => array(
		'pro'   => 'inactive',
		'state' => 'pro_inactive',
	),
	'pro-without-library' => array(
		'pro'   => 'no-source',
		'state' => 'pro_outdated',
	),
	'pro-unlicensed'      => array(
		'pro'   => 'active',
		'state' => 'license_inactive',
	),
	'pro-licensed'        => array(
		'pro'   => 'active-licensed',
		'state' => 'entitled',
	),
);

const WPMOZO_VG_NEWER = '99.0.0';
const WPMOZO_VG_PRO   = 'wpmozo-blocks-and-addons-pro/wpmozo-blocks-and-addons-pro.php';

if ( empty( $wpmozo_vg_opts['child'] ) ) {
	wpmozo_vg_parent( $wpmozo_vg_opts );
} else {
	wpmozo_vg_child( $wpmozo_vg_opts );
}

/**
 * Run every scenario in its own PHP process (Pro's state is fixed when plugins load), with the
 * same PHP settings as this one, and report.
 *
 * @param array $opts Command-line options.
 */
function wpmozo_vg_parent( $opts ) {
	$ini = array();
	foreach ( array( 'mysqli.default_socket', 'pdo_mysql.default_socket', 'memory_limit' ) as $key ) {
		if ( false !== ini_get( $key ) && '' !== ini_get( $key ) ) {
			$ini[] = '-d ' . escapeshellarg( $key . '=' . ini_get( $key ) );
		}
	}
	$passed = 0;
	$failed = 0;
	foreach ( array_keys( WPMOZO_VG_SCENARIOS ) as $scenario ) {
		$command = escapeshellarg( PHP_BINARY ) . ' ' . implode( ' ', $ini ) . ' ' . escapeshellarg( __FILE__ )
			. ' --wp=' . escapeshellarg( $opts['wp'] )
			. ( empty( $opts['cdn'] ) ? '' : ' --cdn=' . escapeshellarg( $opts['cdn'] ) )
			. ' --child=' . escapeshellarg( $scenario ) . ' 2>&1';
		$output  = array();
		exec( $command, $output, $code ); // phpcs:ignore WordPress.PHP.DiscouragedPHPFunctions.system_calls_exec
		echo "== $scenario\n";
		$results = null;
		foreach ( $output as $line ) {
			if ( 0 === strpos( $line, 'WPMOZO_VG_RESULTS ' ) ) {
				$results = json_decode( substr( $line, strlen( 'WPMOZO_VG_RESULTS ' ) ), true );
			}
		}
		if ( ! is_array( $results ) ) {
			++$failed;
			echo "  FAIL  scenario did not finish (exit $code)\n    " . implode( "\n    ", array_slice( $output, -15 ) ) . "\n";
			continue;
		}
		foreach ( $results as $check ) {
			if ( $check['ok'] ) {
				++$passed;
				echo "  ok    {$check['name']}\n";
			} else {
				++$failed;
				echo "  FAIL  {$check['name']}\n    " . wp_json_encode_fallback( $check['detail'] ) . "\n";
			}
		}
	}
	echo "\n$passed passed, $failed failed\n";
	exit( $failed ? 1 : 0 );
}

/**
 * JSON for a failure detail, before WordPress is loaded.
 *
 * @param mixed $value Value.
 * @return string
 */
function wp_json_encode_fallback( $value ) {
	return (string) json_encode( $value, JSON_UNESCAPED_SLASHES ); // phpcs:ignore WordPress.WP.AlternativeFunctions.json_encode_json_encode
}

/**
 * One scenario: boot WordPress with Pro in the given state, then check the catalog and content routes.
 *
 * @param array $opts Command-line options.
 */
function wpmozo_vg_child( $opts ) {
	$scenario = WPMOZO_VG_SCENARIOS[ $opts['child'] ];
	$root     = rtrim( $opts['wp'], '/' );

	// Pro active or not, in memory only: hooks registered before WordPress loads.
	$GLOBALS['wp_filter']['option_active_plugins'][10][] = array(
		'function'      => function ( $plugins ) use ( $scenario ) {
			$plugins = array_values( array_diff( (array) $plugins, array( WPMOZO_VG_PRO ) ) );
			if ( 0 === strpos( $scenario['pro'], 'active' ) || 'no-source' === $scenario['pro'] ) {
				$plugins[] = WPMOZO_VG_PRO;
			}
			return $plugins;
		},
		'accepted_args' => 1,
	);
	// One block turned off in the WPMozo settings, in memory only: a WPMozo block of the fourth Lite
	// pattern (the first three get injected requirements). The option is read once, while Lite loads.
	$GLOBALS['wpmozo_vg_disabled'] = wpmozo_vg_pick_disabled( rtrim( empty( $opts['cdn'] ) ? $root . '/wp-content/wpmozo-cdn' : $opts['cdn'], '/' ) . '/wpmozo-blocks-and-addons/patterns/lite/catalog.json' );
	if ( $GLOBALS['wpmozo_vg_disabled'] ) {
		$turn_off = array(
			'function'      => function ( $value ) {
				$value    = is_array( $value ) ? $value : array();
				$inactive = isset( $value['wpmozo_inactive_blocks'] ) ? $value['wpmozo_inactive_blocks'] : '';
				$inactive = is_array( $inactive ) ? $inactive : array_filter( explode( ',', (string) $inactive ) );

				$inactive[]                        = substr( $GLOBALS['wpmozo_vg_disabled']['block'], strlen( 'wpmozo/' ) );
				$value['wpmozo_inactive_blocks']   = implode( ',', array_unique( $inactive ) );
				return $value;
			},
			'accepted_args' => 1,
		);
		// option_ runs when the option is saved, default_option_ when the site never saved it.
		$GLOBALS['wp_filter']['option_wpmozo-blocks-and-addons-option'][10][]         = $turn_off;
		$GLOBALS['wp_filter']['default_option_wpmozo-blocks-and-addons-option'][10][] = $turn_off;
	}
	define( 'WP_USE_THEMES', false );
	$_SERVER['HTTP_HOST']   = isset( $_SERVER['HTTP_HOST'] ) ? $_SERVER['HTTP_HOST'] : 'localhost';
	$_SERVER['SERVER_NAME'] = isset( $_SERVER['SERVER_NAME'] ) ? $_SERVER['SERVER_NAME'] : 'localhost';
	require $root . '/wp-load.php';

	$checks = array();
	$check  = function ( $name, $ok, $detail = null ) use ( &$checks ) {
		$checks[] = array(
			'name'   => $name,
			'ok'     => (bool) $ok,
			'detail' => $ok ? null : $detail,
		);
	};
	$finish = function () use ( &$checks ) {
		echo "\nWPMOZO_VG_RESULTS " . wp_json_encode( $checks ) . "\n";
		exit( 0 );
	};

	if ( ! class_exists( 'Mozo_Bna_Library' ) ) {
		$check( 'Lite and its Pattern Library are loaded', false, 'Mozo_Bna_Library is missing' );
		$finish();
	}
	if ( ! Mozo_Bna_Library::pro_installed() ) {
		$check( 'Pro is installed on this site (needed for every scenario)', false, 'install Pro (it may stay inactive)' );
		$finish();
	}
	$pro_active = defined( 'WPMOZO_BNA_PRO_VERSION' );
	$check(
		'Pro is ' . ( $pro_active ? 'active' : 'inactive' ) . ' as the scenario needs',
		$pro_active === ( 0 === strpos( $scenario['pro'], 'active' ) || 'no-source' === $scenario['pro'] ),
		array( 'pro' => $scenario['pro'] )
	);
	if ( 'missing' === $scenario['pro'] ) {
		// get_plugins() is cached under this key: a list without Pro stands for "not installed".
		wp_cache_set( 'plugins', array( '' => array() ), 'plugins' );
	}
	if ( 'no-source' === $scenario['pro'] ) {
		// An active Pro that registers no library source: one from before the library.
		remove_action( 'wpmozo_bna_library_register_sources', array( 'Mozo_Bna_Pro_Library', 'register_source' ) );
	}
	$licence = 'active-licensed' === $scenario['pro'] ? 'wpmozo-test-activation' : '';
	add_filter(
		'pre_site_option_wpmozo_blocks_and_addons_license_key',
		function () use ( $licence ) {
			return $licence;
		}
	);

	// The CDN, from disk, with requirements injected into the catalogs.
	$cdn      = rtrim( empty( $opts['cdn'] ) ? WP_CONTENT_DIR . '/wpmozo-cdn' : $opts['cdn'], '/' ) . '/wpmozo-blocks-and-addons/patterns/';
	$lite_ver = WPMOZO_BNA_VERSION;
	$pro_ver  = $pro_active ? WPMOZO_BNA_PRO_VERSION : '1.0.0';
	$plan     = wpmozo_vg_plan( $cdn, $lite_ver, $pro_ver );
	if ( null === $plan ) {
		$check( 'the CDN catalogs have at least 3 Lite and 3 Pro patterns', false, $cdn );
		$finish();
	}
	$cdn_log = array();
	add_filter(
		'pre_http_request',
		function ( $pre, $args, $url ) use ( $cdn, $plan, &$cdn_log ) {
			$body = isset( $args['body'] ) && is_array( $args['body'] ) ? $args['body'] : array();
			if ( false === strpos( $url, 'wpmozo-cdn' ) || empty( $body['type'] ) || empty( $body['source'] ) ) {
				return new WP_Error( 'wpmozo_vg_offline', 'Outbound HTTP is blocked in this test.' );
			}
			$cdn_log[] = $body['type'] . ':' . $body['source'] . ( isset( $body['name'] ) ? ':' . $body['name'] : '' );
			$base      = $cdn . $body['source'] . '/';
			if ( 'catalog' === $body['type'] ) {
				$catalog = json_decode( (string) file_get_contents( $base . 'catalog.json' ), true );
				foreach ( $catalog['patterns'] as &$pattern ) {
					$id = $body['source'] . '/' . $pattern['slug'];
					if ( isset( $plan[ $id ] ) ) {
						$requires = isset( $pattern['requires'] ) ? $pattern['requires'] : array();
						$requires = array_merge(
							array(
								'plugins' => new stdClass(),
								'lite'    => '',
								'wp'      => '',
							),
							$requires,
							$plan[ $id ]['requires']
						);

						$pattern['requires'] = $requires;
					}
				}
				unset( $pattern );
				$text = wp_json_encode( $catalog );
			} elseif ( 'map' === $body['type'] ) {
				$text = (string) file_get_contents( $base . 'data/media.json' );
			} else {
				if ( 'pro' === $body['source'] && empty( $body['license_key'] ) ) {
					return array(
						'response' => array(
							'code'    => 403,
							'message' => 'Forbidden',
						),
						'body'     => '{"error":"license_required"}',
						'headers'  => array(),
						'cookies'  => array(),
					);
				}
				$text = (string) file_get_contents( $base . 'patterns/' . $body['name'] . '/content.json' );
			}
			return array(
				'response' => array(
					'code'    => 200,
					'message' => 'OK',
				),
				'body'     => $text,
				'headers'  => array(),
				'cookies'  => array(),
			);
		},
		1,
		3
	);

	$admins = get_users(
		array(
			'role'   => 'administrator',
			'number' => 1,
		)
	);
	wp_set_current_user( $admins ? $admins[0]->ID : 0 );
	$library = Mozo_Bna_Library::instance();
	$library->registry()->flush_remote_cache();

	try {
		wpmozo_vg_checks( $check, $scenario, $plan, $library, $lite_ver, $pro_ver );
	} catch ( Throwable $e ) {
		$check( 'no exception', false, get_class( $e ) . ': ' . $e->getMessage() . ' @ ' . $e->getFile() . ':' . $e->getLine() );
	}

	$check(
		'only the CDN was asked, and no Pro content without a licence',
		! array_filter(
			$cdn_log,
			function ( $line ) use ( $scenario ) {
				return 0 === strpos( $line, 'content:pro:' ) && 'entitled' !== $scenario['state'];
			}
		),
		$cdn_log
	);

	// Leave the site with the real catalogs.
	$library->registry()->flush_remote_cache();
	$finish();
}

/**
 * Which patterns get which injected requirements, and what each must report.
 *
 * Lite patterns: one needs a newer Lite, one needs exactly this Lite, one has a requirement this
 * Lite doesn't know. Pro patterns: one needs a newer Pro, one needs exactly this Pro, one needs a
 * newer Pro and a newer Lite.
 *
 * @param string $cdn      CDN patterns folder.
 * @param string $lite_ver Installed Lite version.
 * @param string $pro_ver  Installed Pro version (1.0.0 when Pro isn't active).
 * @return array|null [ id => { requires, role } ], or null without enough patterns.
 */
function wpmozo_vg_plan( $cdn, $lite_ver, $pro_ver ) {
	$slugs = array();
	foreach ( array( 'lite', 'pro' ) as $source ) {
		$catalog = json_decode( (string) @file_get_contents( $cdn . $source . '/catalog.json' ), true );
		$active  = array();
		foreach ( is_array( $catalog ) && isset( $catalog['patterns'] ) ? $catalog['patterns'] : array() as $pattern ) {
			if ( ! isset( $pattern['status'] ) || 'active' === $pattern['status'] ) {
				$active[] = $source . '/' . $pattern['slug'];
			}
		}
		sort( $active );
		if ( count( $active ) < 3 ) {
			return null;
		}
		$slugs[ $source ] = $active;
	}
	return array(
		$slugs['lite'][0] => array(
			'role'     => 'lite-newer',
			'requires' => array( 'lite' => WPMOZO_VG_NEWER ),
		),
		$slugs['lite'][1] => array(
			'role'     => 'lite-met',
			'requires' => array( 'lite' => $lite_ver ),
		),
		$slugs['lite'][2] => array(
			'role'     => 'unknown-key',
			'requires' => array( 'wpmozo_future_requirement' => '>=1.0' ),
		),
		$slugs['pro'][0]  => array(
			'role'     => 'pro-newer',
			'requires' => array( 'pro' => WPMOZO_VG_NEWER ),
		),
		$slugs['pro'][1]  => array(
			'role'     => 'pro-met',
			'requires' => array( 'pro' => $pro_ver ),
		),
		$slugs['pro'][2]  => array(
			'role'     => 'both-newer',
			'requires' => array(
				'pro'  => WPMOZO_VG_NEWER,
				'lite' => WPMOZO_VG_NEWER,
			),
		),
	);
}

/**
 * The block to turn off: the first WPMozo block of the fourth active Lite pattern (sorted by id).
 *
 * @param string $file Lite catalog.json.
 * @return array|null { pattern, block }, or null with fewer than four Lite patterns.
 */
function wpmozo_vg_pick_disabled( $file ) {
	$catalog = json_decode( (string) @file_get_contents( $file ), true );
	$found   = array();
	foreach ( is_array( $catalog ) && isset( $catalog['patterns'] ) ? $catalog['patterns'] : array() as $pattern ) {
		$blocks = preg_grep( '#^wpmozo/#', isset( $pattern['blocks'] ) ? $pattern['blocks'] : array() );
		if ( ( ! isset( $pattern['status'] ) || 'active' === $pattern['status'] ) && $blocks ) {
			$found[ 'lite/' . $pattern['slug'] ] = reset( $blocks );
		}
	}
	ksort( $found );
	$ids = array_keys( $found );
	return isset( $ids[3] ) ? array(
		'pattern' => $ids[3],
		'block'   => $found[ $ids[3] ],
	) : null;
}

/**
 * GET a library route as the current user.
 *
 * @param string $route Route.
 * @return array { status, data }
 */
function wpmozo_vg_get( $route ) {
	$response = rest_do_request( new WP_REST_Request( 'GET', $route ) );
	return array(
		'status' => $response->get_status(),
		'data'   => rest_get_server()->response_to_data( $response, false ),
	);
}

/**
 * The checks of one scenario.
 *
 * @param callable         $check    Reporter: fn( name, ok, detail ).
 * @param array            $scenario Scenario.
 * @param array            $plan     Injected requirements (wpmozo_vg_plan()).
 * @param Mozo_Bna_Library $library  Library.
 * @param string           $lite_ver Installed Lite version.
 * @param string           $pro_ver  Installed Pro version.
 */
function wpmozo_vg_checks( $check, $scenario, $plan, $library, $lite_ver, $pro_ver ) {
	$teaser   = in_array( $scenario['state'], array( 'pro_missing', 'pro_inactive', 'pro_outdated' ), true );
	$newer    = WPMOZO_VG_NEWER;
	$response = wpmozo_vg_get( '/wpmozo/v1/library/catalog' );
	$data     = $response['data'];
	$check( 'catalog answers 200', 200 === $response['status'], $response );
	if ( 200 !== $response['status'] ) {
		return;
	}
	$patterns = array();
	foreach ( $data['patterns'] as $item ) {
		$patterns[ $item['id'] ] = $item;
	}
	$source = null;
	foreach ( $data['sources'] as $item ) {
		if ( 'pro' === $item['id'] ) {
			$source = $item;
		}
	}

	// The Pro source: Pro's own, or Lite's teaser, with the expected state.
	$check(
		"Pro source is listed with state {$scenario['state']}" . ( $teaser ? ' (teaser)' : '' ),
		$source && $scenario['state'] === $source['state'] && $teaser === ! empty( $source['teaser'] ),
		$source
	);
	$check(
		'context.pro.source is true only for Pro\'s own source',
		( ! $teaser ) === ! empty( $data['context']['pro']['source'] ),
		$data['context']['pro']
	);
	$check(
		'context links: updates, plugins and WPMozo settings screens for an administrator',
		! empty( $data['context']['links']['updates'] ) && ! empty( $data['context']['links']['plugins'] ) && false !== strpos( (string) $data['context']['links']['settings'], 'page=wpmozo-blocks-and-addons' ),
		$data['context']['links']
	);
	$pro_items = array_filter(
		$patterns,
		function ( $item ) {
			return 'pro' === $item['source'];
		}
	);
	$check( 'Pro patterns are listed', count( $pro_items ) >= 3, array_keys( $patterns ) );
	$check(
		'every Pro pattern has a thumbnail URL (previews in every state)',
		! array_filter(
			$pro_items,
			function ( $item ) {
				return empty( $item['thumbnail']['url'] );
			}
		),
		array_map(
			function ( $item ) {
				return $item['thumbnail'];
			},
			$pro_items
		)
	);

	if ( 'entitled' !== $scenario['state'] ) {
		$wrong = array();
		foreach ( $pro_items as $id => $item ) {
			$reasons = $item['availability']['reasons'];
			if ( 'locked' !== $item['availability']['state'] || $scenario['state'] !== $reasons[0] ) {
				$wrong[ $id ] = $item['availability'];
			}
			if ( $teaser && preg_grep( '/^(block_missing|pro_outdated:)/', $reasons ) ) {
				$wrong[ $id ] = $item['availability'];
			}
		}
		$check(
			"every Pro pattern is locked, {$scenario['state']} first" . ( $teaser ? ', with no block_missing or Pro version reason' : '' ),
			! $wrong,
			$wrong
		);
		$id     = array_keys( $pro_items )[0];
		$answer = wpmozo_vg_get( '/wpmozo/v1/library/patterns/' . $id );
		$check(
			'content route refuses a Pro pattern: 403, locked, no content',
			403 === $answer['status'] && 'wpmozo_library_locked' === $answer['data']['code'] && $scenario['state'] === $answer['data']['data']['reasons'][0] && ! isset( $answer['data']['content'] ),
			$answer
		);
	}

	// Injected requirements.
	foreach ( $plan as $id => $item ) {
		$got = isset( $patterns[ $id ] ) ? $patterns[ $id ]['availability'] : null;
		if ( null === $got ) {
			$check( "$id is listed", false, array_keys( $patterns ) );
			continue;
		}
		$reasons = $got['reasons'];
		switch ( $item['role'] ) {
			case 'lite-newer':
				$check( "$id needing Lite $newer: unavailable, lite_outdated:$newer", 'unavailable' === $got['state'] && array( "lite_outdated:$newer" ) === array_slice( $reasons, 0, 1 ), $got );
				$answer = wpmozo_vg_get( '/wpmozo/v1/library/patterns/' . $id );
				$check( "$id: content route answers 409 with lite_outdated:$newer and no content", 409 === $answer['status'] && in_array( "lite_outdated:$newer", $answer['data']['data']['reasons'], true ) && ! isset( $answer['data']['content'] ), $answer );
				break;
			case 'lite-met':
				$check( "$id needing this Lite ($lite_ver): no lite_outdated", ! preg_grep( '/^lite_outdated/', $reasons ), $got );
				break;
			case 'unknown-key':
				$check( "$id with an unknown requirement: lite_outdated (no version)", in_array( 'lite_outdated', $reasons, true ), $got );
				break;
			case 'pro-newer':
				if ( 'entitled' === $scenario['state'] ) {
					$check( "$id needing Pro $newer: unavailable, pro_outdated:$newer", 'unavailable' === $got['state'] && array( "pro_outdated:$newer" ) === $reasons, $got );
					$answer = wpmozo_vg_get( '/wpmozo/v1/library/patterns/' . $id );
					$check( "$id: content route answers 409 with pro_outdated:$newer", 409 === $answer['status'] && in_array( "pro_outdated:$newer", $answer['data']['data']['reasons'], true ) && ! isset( $answer['data']['content'] ), $answer );
				} elseif ( $teaser ) {
					$check( "$id needing Pro $newer on the teaser: only the teaser state", array( $scenario['state'] ) === $reasons, $got );
				} else {
					$check( "$id needing Pro $newer while unlicensed: licence first, then pro_outdated:$newer", array( $scenario['state'], "pro_outdated:$newer" ) === $reasons, $got );
				}
				break;
			case 'pro-met':
				$check( "$id needing this Pro ($pro_ver): no pro_outdated", ! preg_grep( '/^pro_outdated:/', $reasons ), $got );
				break;
			case 'both-newer':
				$expect = $teaser ? array( $scenario['state'], "lite_outdated:$newer" ) : ( 'entitled' === $scenario['state'] ? array( "pro_outdated:$newer", "lite_outdated:$newer" ) : array( $scenario['state'], "pro_outdated:$newer", "lite_outdated:$newer" ) );
				$check( "$id needing newer Pro and Lite: reasons in order " . implode( ', ', $expect ), $expect === $reasons, $got );
				break;
		}
	}

	// Lite patterns without injected requirements are unaffected by Pro's state.
	$free = array();
	foreach ( $patterns as $id => $item ) {
		if ( 'lite' === $item['source'] && ! isset( $plan[ $id ] ) && preg_grep( '/^(pro_|license_)/', $item['availability']['reasons'] ) ) {
			$free[ $id ] = $item['availability'];
		}
	}
	$check( 'free patterns never carry a Pro or licence reason', ! $free, $free );

	// A block turned off in the WPMozo settings.
	$disabled = $GLOBALS['wpmozo_vg_disabled'];
	if ( $disabled ) {
		$got = isset( $patterns[ $disabled['pattern'] ] ) ? $patterns[ $disabled['pattern'] ]['availability'] : null;
		$check(
			"{$disabled['pattern']} with {$disabled['block']} turned off: unavailable, block_disabled:{$disabled['block']}",
			$got && 'unavailable' === $got['state'] && in_array( 'block_disabled:' . $disabled['block'], $got['reasons'], true ),
			$got
		);
	} else {
		$check( 'a fourth Lite pattern with a WPMozo block exists, to turn its block off', false, null );
	}

	// A user who can't manage plugins or settings gets no action links.
	$deny = function ( $allcaps ) {
		foreach ( array( 'update_plugins', 'activate_plugins', 'install_plugins', 'manage_options' ) as $cap ) {
			$allcaps[ $cap ] = false;
		}
		return $allcaps;
	};
	add_filter( 'user_has_cap', $deny );
	$limited = wpmozo_vg_get( '/wpmozo/v1/library/catalog' );
	remove_filter( 'user_has_cap', $deny );
	$check(
		'no updates, plugins or settings link for a user who can\'t manage plugins or settings',
		200 === $limited['status'] && '' === $limited['data']['context']['links']['updates'] && '' === $limited['data']['context']['links']['plugins'] && '' === $limited['data']['context']['links']['settings'],
		$limited['data']['context']['links'] ?? $limited
	);

	// Reason order (Mozo_Bna_Library::REASON_ORDER).
	$sorted = Mozo_Bna_Library::sort_reasons( array( 'invalid_content', 'block_missing:wpmozo/a', 'lite_outdated:2.0.0', 'pro_outdated:2.0.0', 'license_expired', 'pro_missing', 'something_new', 'block_disabled:wpmozo/b', 'pro_outdated' ) );
	$check(
		'reasons sort most actionable first, unknown codes last',
		array( 'pro_missing', 'pro_outdated', 'license_expired', 'pro_outdated:2.0.0', 'lite_outdated:2.0.0', 'block_disabled:wpmozo/b', 'block_missing:wpmozo/a', 'invalid_content', 'something_new' ) === $sorted,
		$sorted
	);
}
