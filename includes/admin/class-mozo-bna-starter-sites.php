<?php
/**
 * Starter Sites: point users to the free WPMozo Starter plugin.
 *
 * Adds "Starter Sites" under the Blocks and Addons menu. While WPMozo Starter
 * is not active, the page explains what starter sites are and offers one
 * button that installs and activates WPMozo Starter from WordPress.org (core
 * updater, after a click). Once WPMozo Starter is active, the menu item opens
 * its screen. This plugin contains no import code and no remote calls.
 *
 * @package WPMozo_Blocks_And_Addons
 * @since   1.10.0
 */

defined( 'ABSPATH' ) || exit;

class Mozo_Bna_Starter_Sites {

	const SLUG      = 'wpmozo-starter';
	const FILE      = 'wpmozo-starter/wpmozo-starter.php';
	const PAGE      = 'wpmozo-bna-starter-sites';
	const PARENT    = 'wpmozo-blocks-and-addons';

	public function __construct() {
		add_action( 'admin_menu', array( $this, 'menu' ), 20 );
		add_action( 'admin_init', array( $this, 'maybe_open_starter' ) );
		add_action( 'admin_enqueue_scripts', array( $this, 'assets' ) );
		add_action( 'admin_footer', array( $this, 'templates' ) );
	}

	/** 'active', 'installed' or 'missing'. */
	public static function state() {
		if ( ! function_exists( 'get_plugins' ) ) {
			require_once ABSPATH . 'wp-admin/includes/plugin.php';
		}
		if ( is_plugin_active( self::FILE ) ) {
			return 'active';
		}
		return isset( get_plugins()[ self::FILE ] ) ? 'installed' : 'missing';
	}

	public function menu() {
		add_submenu_page(
			self::PARENT,
			esc_html__( 'Starter Sites', 'wpmozo-blocks-and-addons' ),
			esc_html__( 'Starter Sites', 'wpmozo-blocks-and-addons' ),
			'install_plugins',
			self::PAGE,
			array( $this, 'page' )
		);
	}

	/** With WPMozo Starter active, the menu item goes straight to its screen. */
	public function maybe_open_starter() {
		// phpcs:ignore WordPress.Security.NonceVerification.Recommended
		if ( isset( $_GET['page'] ) && self::PAGE === $_GET['page'] && 'active' === self::state() ) {
			wp_safe_redirect( admin_url( 'themes.php?page=wpmozo-starter' ) );
			exit;
		}
	}

	private static function data() {
		return array(
			'state'       => self::state(),
			'slug'        => self::SLUG,
			'activateUrl' => wp_nonce_url( admin_url( 'plugins.php?action=activate&plugin=' . rawurlencode( self::FILE ) ), 'activate-plugin_' . self::FILE ),
			'screenUrl'   => admin_url( 'themes.php?page=wpmozo-starter' ),
			'i18n'        => array(
				'install'    => __( 'Install WPMozo Starter', 'wpmozo-blocks-and-addons' ),
				'activate'   => __( 'Activate WPMozo Starter', 'wpmozo-blocks-and-addons' ),
				'installing' => __( 'Installing…', 'wpmozo-blocks-and-addons' ),
				'activating' => __( 'Activating…', 'wpmozo-blocks-and-addons' ),
				'failed'     => __( 'WPMozo Starter could not be installed from WordPress.org. Go to Plugins > Add New and search for WPMozo Starter.', 'wpmozo-blocks-and-addons' ),
			),
		);
	}

	public function page() {
		$data   = self::data();
		$button = 'installed' === $data['state']
			? sprintf( '<a class="button button-primary button-hero wpmozo-bna-starter-button" data-starter-action="activate" href="%s">%s</a>', esc_url( $data['activateUrl'] ), esc_html( $data['i18n']['activate'] ) )
			: sprintf(
				'<a class="button button-primary button-hero wpmozo-bna-starter-button" data-starter-action="install" href="%s">%s</a>',
				esc_url( wp_nonce_url( self_admin_url( 'update.php?action=install-plugin&plugin=' . self::SLUG ), 'install-plugin_' . self::SLUG ) ),
				esc_html( $data['i18n']['install'] )
			);
		?>
		<div class="wrap wpmozo-bna-starter-page">
			<h1><?php esc_html_e( 'Start with a ready-made site', 'wpmozo-blocks-and-addons' ); ?></h1>
			<p class="wpmozo-bna-starter-lead"><?php esc_html_e( 'Starter sites are complete websites built with WPMozo Blocks and Addons on the free WPMozo Canvas theme. Import one, then change the words, photos and colours to make it yours.', 'wpmozo-blocks-and-addons' ); ?></p>
			<ul class="wpmozo-bna-starter-list">
				<li><?php esc_html_e( 'Free sites use only the free blocks in this plugin.', 'wpmozo-blocks-and-addons' ); ?></li>
				<li><?php esc_html_e( 'Pages, header, footer, menus, images and styles come in together.', 'wpmozo-blocks-and-addons' ); ?></li>
				<li><?php esc_html_e( 'Pages you made yourself are never changed.', 'wpmozo-blocks-and-addons' ); ?></li>
			</ul>
			<p><?php echo $button; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- escaped above. ?></p>
			<p class="description"><?php esc_html_e( 'WPMozo Starter is a free plugin from WordPress.org. Every starter site is built for the free WPMozo Canvas theme, and WPMozo Starter installs it from WordPress.org too.', 'wpmozo-blocks-and-addons' ); ?></p>
		</div>
		<?php
	}

	public function assets( $hook ) {
		if ( false === strpos( (string) $hook, self::PAGE ) || ! current_user_can( 'install_plugins' ) ) {
			return;
		}
		wp_enqueue_script( 'wpmozo-bna-starter-sites', WPMOZO_BNA_INC_DIR_URL . 'admin/assets/js/starter-sites.js', array( 'updates' ), WPMOZO_BNA_VERSION, true );
		wp_localize_script( 'wpmozo-bna-starter-sites', 'wpmozoBnaStarter', self::data() );
		wp_add_inline_style( 'common', '.wpmozo-bna-starter-page{max-width:720px}.wpmozo-bna-starter-lead{font-size:16px;line-height:1.6}.wpmozo-bna-starter-list{list-style:disc;padding-left:20px;line-height:1.7}' );
	}

	/** Templates the core "updates" script expects outside the Plugins screen. */
	public function templates() {
		if ( ! wp_script_is( 'wpmozo-bna-starter-sites', 'enqueued' ) ) {
			return;
		}
		wp_print_request_filesystem_credentials_modal();
		wp_print_admin_notice_templates();
	}
}

new Mozo_Bna_Starter_Sites();
