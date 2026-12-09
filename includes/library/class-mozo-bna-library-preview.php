<?php
/**
 * Pattern Library live preview: one pattern rendered as a real front-end page.
 *
 * The preview panel of the library window shows this page in an iframe, so hover effects, tilt,
 * counters, charts and sliders work as they will on a published page, in the site's own theme.
 *
 * Stored pattern content has the editor-generated parts stripped (block IDs and wrapper CSS), so the
 * editor rebuilds the blocks the way Insert does and posts the result here (POST
 * wpmozo/v1/library/preview). It is checked again like any delivered content (same validator, the
 * blocks must be exactly the pattern's declared blocks, the pattern must be insertable or only held
 * back by the role), kept for ten minutes under a random token that belongs to the user, and rendered
 * by this page. Nothing is saved as a post. Links in the page are disabled.
 *
 * @package WPMozo_Blocks_And_Addons
 */

defined( 'ABSPATH' ) || exit;

/**
 * Live preview.
 */
final class Mozo_Bna_Library_Preview {

	/**
	 * Query argument that carries the preview token.
	 *
	 * @var string
	 */
	const QUERY_ARG = 'wpmozo_pattern_preview';

	/**
	 * Seconds a preview is kept.
	 *
	 * @var int
	 */
	const TTL = 600;

	/**
	 * Largest wrapper CSS accepted, in bytes.
	 *
	 * @var int
	 */
	const MAX_CSS_BYTES = 262144;

	/**
	 * Library service.
	 *
	 * @var Mozo_Bna_Library
	 */
	private $library;

	/**
	 * Constructor.
	 *
	 * @param Mozo_Bna_Library $library Library service.
	 */
	public function __construct( $library ) {
		$this->library = $library;
	}

	/**
	 * Hook the route and the page. The page does nothing unless the request carries the query argument.
	 */
	public function register() {
		add_action( 'rest_api_init', array( $this, 'register_route' ) );
		add_action( 'template_redirect', array( $this, 'maybe_render' ), 0 );
	}

	/**
	 * Whether a pattern may be previewed live: it can be inserted, or only the role (no
	 * unfiltered_html) stops it. A preview saves nothing, so that role limit doesn't apply to it.
	 *
	 * @param array $availability Availability (state, reasons).
	 * @return bool
	 */
	public static function is_previewable( $availability ) {
		if ( 'available' === $availability['state'] ) {
			return true;
		}
		return 'unavailable' === $availability['state'] && array( 'role_unfiltered_html' ) === array_values( $availability['reasons'] );
	}

	/**
	 * Register POST wpmozo/v1/library/preview.
	 */
	public function register_route() {
		register_rest_route(
			Mozo_Bna_Library_Rest::REST_NAMESPACE,
			'/library/preview',
			array(
				'methods'             => WP_REST_Server::CREATABLE,
				'callback'            => array( $this, 'create' ),
				'permission_callback' => array( $this, 'check_permission' ),
				'args'                => array(
					'id'      => array(
						'type'     => 'string',
						'required' => true,
						'pattern'  => '^[a-z0-9]+(-[a-z0-9]+)*/[a-z0-9]+(-[a-z0-9]+)*$',
					),
					'content' => array(
						'type'     => 'string',
						'required' => true,
					),
					'css'     => array(
						'type'    => 'string',
						'default' => '',
					),
				),
			)
		);
	}

	/**
	 * Same access as the other library routes.
	 *
	 * @return bool
	 */
	public function check_permission() {
		return is_user_logged_in() && current_user_can( Mozo_Bna_Library::capability() ) && Mozo_Bna_Library::is_enabled();
	}

	/**
	 * Check the rebuilt content and keep it for the preview page.
	 *
	 * @param WP_REST_Request $request Request.
	 * @return WP_REST_Response|WP_Error
	 */
	public function create( $request ) {
		$id      = $request['id'];
		$content = $request['content'];
		$css     = (string) $request['css'];

		list( $source, $slug ) = explode( '/', $id );
		$pattern               = $this->library->registry()->get_pattern( $source, $slug );
		if ( null === $pattern || 'hidden' === $pattern['status'] ) {
			return new WP_Error( 'wpmozo_library_not_found', __( 'Pattern not found.', 'wpmozo-blocks-and-addons' ), array( 'status' => 404 ) );
		}
		$analysis     = $this->library->analyse( $pattern, true );
		$availability = $this->library->availability( $pattern, $analysis );
		$this->library->save_analysis_cache();
		if ( 'locked' === $availability['state'] ) {
			return new WP_Error( 'wpmozo_library_locked', __( 'This pattern needs WPMozo Pro with an activated licence.', 'wpmozo-blocks-and-addons' ), array( 'status' => 403 ) );
		}
		if ( ! self::is_previewable( $availability ) ) {
			return new WP_Error( 'wpmozo_library_unavailable', __( 'This pattern is not available on this site.', 'wpmozo-blocks-and-addons' ), array( 'status' => 409 ) );
		}

		// The rebuilt content is checked like delivered content, and must be this pattern's blocks.
		$check = $this->library->validator()->validate( $content );
		if ( empty( $check['valid'] ) || $check['blocks'] !== $pattern['blocks'] || strlen( $css ) > self::MAX_CSS_BYTES ) {
			return new WP_Error( 'wpmozo_library_invalid', __( 'This pattern failed validation.', 'wpmozo-blocks-and-addons' ), array( 'status' => 422 ) );
		}

		$token = wp_generate_password( 32, false, false );
		set_transient(
			$this->key( $token ),
			array(
				'user'    => get_current_user_id(),
				'id'      => $id,
				'title'   => $pattern['title'],
				'content' => $content,
				// Nothing that could end the <style> element.
				'css'     => str_replace( '<', '', $css ),
			),
			self::TTL
		);

		$response = new WP_REST_Response(
			array(
				'url' => add_query_arg( self::QUERY_ARG, $token, home_url( '/' ) ),
			)
		);
		$response->header( 'Cache-Control', 'no-store' );
		return $response;
	}

	/**
	 * Transient key of a preview.
	 *
	 * @param string $token Token.
	 * @return string
	 */
	private function key( $token ) {
		return 'wpmozo_lib_pv_' . $token;
	}

	/**
	 * Render the preview page, or answer with an error page.
	 */
	public function maybe_render() {
		// phpcs:ignore WordPress.Security.NonceVerification.Recommended -- The random token is the credential; it belongs to one user.
		if ( ! isset( $_GET[ self::QUERY_ARG ] ) || ! is_string( $_GET[ self::QUERY_ARG ] ) ) {
			return;
		}
		// phpcs:ignore WordPress.Security.NonceVerification.Recommended, WordPress.Security.ValidatedSanitizedInput.InputNotSanitized -- Matched against a strict pattern below.
		$token = wp_unslash( $_GET[ self::QUERY_ARG ] );

		if ( ! $this->check_permission() ) {
			$this->fail( 403, __( 'You are not allowed to preview this pattern.', 'wpmozo-blocks-and-addons' ) );
		}
		$data = preg_match( '/^[A-Za-z0-9]{32}$/', $token ) ? get_transient( $this->key( $token ) ) : false;
		if ( ! is_array( $data ) || get_current_user_id() !== $data['user'] ) {
			$this->fail( 403, __( 'This preview has expired. Close the preview and open it again.', 'wpmozo-blocks-and-addons' ) );
		}

		$this->render( $data );
	}

	/**
	 * Output the page and stop.
	 *
	 * @param array $data Stored preview: title, content (rebuilt block markup) and css (wrapper CSS).
	 */
	private function render( $data ) {
		// Render the blocks before the head is printed, so every block's styles and scripts are queued for it.
		$html = do_blocks( $data['content'] );

		// The wrapper CSS the editor generates per block, which the front end collects from a post's blocks.
		if ( '' !== trim( $data['css'] ) ) {
			add_action(
				'wp_head',
				function () use ( $data ) {
					echo '<style id="wpmozo-preview-wrap-css">' . $data['css'] . '</style>'; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- CSS without any "<" (removed when stored), from a validated pattern.
				},
				100
			);
		}

		add_filter( 'show_admin_bar', '__return_false' );
		add_filter( 'wp_robots', 'wp_robots_no_robots' );
		status_header( 200 );
		nocache_headers();
		header( 'X-Robots-Tag: noindex, nofollow' );
		header( 'Content-Type: text/html; charset=' . get_option( 'blog_charset' ) );
		?>
<!DOCTYPE html>
<html <?php language_attributes(); ?>>
<head>
	<meta charset="<?php bloginfo( 'charset' ); ?>">
	<meta name="viewport" content="width=device-width, initial-scale=1">
	<title><?php echo esc_html( $data['title'] ); ?></title>
	<?php wp_head(); ?>
	<style>html{margin-top:0!important}body{margin:0}</style>
</head>
<body <?php body_class( 'wpmozo-pattern-preview' ); ?>>
<?php wp_body_open(); ?>
<div class="entry-content wp-block-post-content">
		<?php echo $html; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Block markup from a validated pattern, as an insert would deliver it. ?>
</div>
		<?php wp_footer(); ?>
<script>
// Links are disabled in the preview: hover, tilt and animations work, clicks go nowhere.
( function () {
	var stop = function ( event ) {
		if ( event.target && event.target.closest && event.target.closest( 'a, area' ) ) {
			event.preventDefault();
		}
	};
	[ 'click', 'auxclick' ].forEach( function ( type ) {
		document.addEventListener( type, stop, true );
	} );
	document.addEventListener( 'submit', function ( event ) {
		event.preventDefault();
	}, true );
}() );
</script>
</body>
</html>
		<?php
		exit;
	}

	/**
	 * A short error page.
	 *
	 * @param int    $status  HTTP status.
	 * @param string $message Message.
	 */
	private function fail( $status, $message ) {
		nocache_headers();
		header( 'X-Robots-Tag: noindex, nofollow' );
		wp_die( esc_html( $message ), '', array( 'response' => (int) $status ) );
	}
}
