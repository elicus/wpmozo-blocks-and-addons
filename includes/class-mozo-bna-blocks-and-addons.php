<?php
/**
 * The file that defines the core plugin class
 *
 * A class definition that includes attributes and functions used across both the
 * public-facing side of the site and the admin area.
 *
 * @link       https://elicus.com
 * @since      1.0.0
 *
 * @package    WPMozo_Blocks_And_Addons
 * @subpackage WPMozo_Blocks_And_Addons/includes
 */

// If this file is called directly, abort.
if ( ! defined( 'WPINC' ) ) {
	die;
}

/**
 * The core plugin class.
 *
 * This is used to define internationalization, admin-specific hooks, and
 * public-facing site hooks.
 *
 * Also maintains the unique identifier of this plugin as well as the current
 * version of the plugin.
 *
 * @since      1.0.0
 * @package    WPMozo_Blocks_And_Addons
 * @subpackage WPMozo_Blocks_And_Addons/includes
 * @author     Elicus <hello@elicus.com>
 */
class Mozo_Bna_Blocks_And_Addons {
	/**
	 * The instances of classes.
	 *
	 * @since  1.0.0
	 * @access protected
	 * @var    array    $classes    The instances of all classes.
	 */
	protected $classes;

	/**
	 * The unique identifier of this plugin.
	 *
	 * @since    1.0.0
	 * @access   protected
	 * @var      string    $plugin_name    The string used to uniquely identify this plugin.
	 */
	protected $plugin_name;

	/**
	 * The current version of the plugin.
	 *
	 * @since    1.0.0
	 * @access   protected
	 * @var      string    $version    The current version of the plugin.
	 */
	protected $version;

	/**
	 * The plugin options.
	 *
	 * @since 1.0.0
	 */
	static $plugin_options;

	/**
	 * The single instance of the class.
	 *
	 * @since 1.0.0
	 * @access protected
	 * @var Mozo_Bna_Blocks_And_Addons $_instance The instances of this class.
	 */
	protected static $_instance = null;

	/**
	 * The instance of this class.
	 *
	 * Ensures only one instance of Mozo_Bna_Blocks_And_Addons is loaded or can be loaded.
	 *
	 * @since 1.0.0
	 * @return Mozo_Bna_Blocks_And_Addons - Main instance.
	 */
	public static function instance() {
		if ( is_null( self::$_instance ) ) {
			self::$_instance = new self();
		}
		return self::$_instance;
	}

	/**
	 * Define the core functionality of the plugin.
	 *
	 * Set the plugin name and the plugin version that can be used throughout the plugin.
	 * Load the dependencies, define the locale, and set the hooks for the admin area and
	 * the public-facing side of the site.
	 *
	 * @since    1.0.0
	 */
	public function __construct() {
		if ( defined( 'WPMOZO_BLOCKS_AND_ADDONS_VERSION' ) ) {
			$this->version = WPMOZO_BNA_VERSION;
		} else {
			$this->version = '1.0.0';
		}
		$this->plugin_name = 'wpmozo-blocks-and-addons';
	}

	/**
	 * The name of the plugin used to uniquely identify it within the context of
	 * WordPress and to define internationalization functionality.
	 *
	 * @since     1.0.0
	 * @return    string    The name of the plugin.
	 */
	public function get_plugin_name() {
		return $this->plugin_name;
	}

	/**
	 * Retrieve the version number of the plugin.
	 *
	 * @since     1.0.0
	 * @return    string    The version number of the plugin.
	 */
	public function get_version() {
		return $this->version;
	}

	/**
	 * Load the required dependencies for this plugin.
	 *
	 * Include the following files that make up the plugin:
	 *
	 * - Defines core functions available on both the front-end and admin.
	 * - Mozo_Bna_Blocks_And_Addons_i18n. Defines internationalization functionality.
	 *
	 * Create an instance of the loader which will be used to register the hooks
	 * with WordPress.
	 *
	 * @since    1.0.0
	 * @access   private
	 */
	private function load_dependencies() {

		/**
		 * The trait class that handle helper functions,
		 * this can be use on multiple plugins.
		 */
		require_once WPMOZO_BNA_INC_DIR_PATH . 'helpers/class-mozo-bna-helpers.php';

		/**
		 * The trait class that handle block helper functions,
		 * this can be use on multiple plugins.
		 */
		require_once WPMOZO_BNA_INC_DIR_PATH . 'helpers/class-mozo-bna-block-helpers.php';

		/**
		 * The class responsible for defining internationalization functionality
		 * of the plugin.
		 */
		require_once WPMOZO_BNA_INC_DIR_PATH . 'class-mozo-bna-blocks-and-addons-i18n.php';

		/**
		 * The class responsible for registering and enqueuing scripts and styles
		 * for the plugin.
		 */
		require_once WPMOZO_BNA_INC_DIR_PATH . 'class-mozo-bna-blocks-and-addons-assets.php';

		/**
		 * The class that manages plugin post types and,
		 * taxonomies of the plugin.
		 */
		require_once WPMOZO_BNA_INC_DIR_PATH . 'class-mozo-bna-post-types.php';

		/**
		 * The class that manages plugin public side functionalities.
		 */
		require_once WPMOZO_BNA_INC_DIR_PATH . 'class-mozo-bna-public.php';

		/**
		 * The integration contract used by add-ons.
		 */
		require_once WPMOZO_BNA_INC_DIR_PATH . 'class-mozo-bna-integration.php';
		require_once WPMOZO_BNA_INC_DIR_PATH . 'mozo-bna-integration-functions.php';

		/**
		 * The Pattern Library (classes only; the registry is built on library REST requests).
		 */
		require_once WPMOZO_BNA_INC_DIR_PATH . 'library/class-mozo-bna-library-registry.php';
		require_once WPMOZO_BNA_INC_DIR_PATH . 'library/class-mozo-bna-library-resolver.php';
		require_once WPMOZO_BNA_INC_DIR_PATH . 'library/class-mozo-bna-library-validator.php';
		require_once WPMOZO_BNA_INC_DIR_PATH . 'library/class-mozo-bna-library-rest.php';
		require_once WPMOZO_BNA_INC_DIR_PATH . 'library/class-mozo-bna-library-media.php';
		require_once WPMOZO_BNA_INC_DIR_PATH . 'library/class-mozo-bna-library-preview.php';
		require_once WPMOZO_BNA_INC_DIR_PATH . 'library/class-mozo-bna-library.php';

		$wpmozo_i18n   = new Mozo_Bna_Blocks_And_Addons_I18n();
		$wpmozo_assets = new Mozo_Bna_Blocks_And_Addons_Assets();

		$this->classes['i18n']  = $wpmozo_i18n;
		$this->classes['astreg']  = $wpmozo_assets;
	}

	/**
	 * Load admin side dependencies.
	 * like metaboxes.
	 *
	 * @since    1.1.0
	 * @access   private
	 */
	private function load_admin_dependencies() {

		// Double check only if admin.
		if ( ! is_admin() ) {
			return;
		}

		/**
		 * The class that manages admin side features.
		 */
		require_once WPMOZO_BNA_INC_DIR_PATH . 'admin/class-mozo-bna-admin.php';

		// Manage plugin admin settings panel.
		require_once WPMOZO_BNA_INC_DIR_PATH . 'admin/panel/class-mozo-bna-panel.php';
	}

	/**
	 * Add all hooks.
	 *
	 * @since  1.0.0
	 */
	public function add_hooks() {
		add_action( 'plugins_loaded', array( $this->classes['i18n'], 'load_plugin_textdomain' ) );
		add_action( 'init', array( $this->classes['astreg'], 'wpmozo_register_scripts_and_styles' ) );
		add_action( 'enqueue_block_editor_assets', array( $this->classes['astreg'], 'enqueue_block_editor_assets' ) );
		add_action( 'wp_enqueue_scripts', array( $this->classes['astreg'], 'enqueue_block_assets' ) );

		// Load all script.js file in footer.
		add_action( 'wp_enqueue_scripts', array( $this->classes['astreg'], 'enqueue_block_script_in_footer' ), 20 );

		// Use a higher priority to ensure our filter runs after others.
		add_filter( 'upload_mimes', array( $this, 'wpmozo_custom_upload_mimes' ), 999 );
		add_filter( 'wp_theme_json_data_theme', array( $this, 'wpmozo_override_theme_json' ), 20 );

		// Early priority: the shared script must print before any block editor script.
		add_action( 'enqueue_block_editor_assets', array( $this->classes['astreg'], 'enqueue_shared_editor_script' ), 1 );
		add_action( 'enqueue_block_editor_assets', array( $this->classes['astreg'], 'enqueue_library_editor_script' ) );

		// Pattern Library REST routes.
		Mozo_Bna_Library::instance()->init_hooks();
	}

	/**
	 * Add admin hooks.
	 *
	 * @since  1.1.0
	 */
	public function add_admin_hooks() {
		add_action( 'admin_enqueue_scripts', array( $this->classes['astreg'], 'enqueue_admin_assets' ) );
	}

	/**
	 * Run the loader to execute all of the hooks with WordPress.
	 *
	 * @since  1.0.0
	 */
	public function run() {
		$this->load_dependencies();
		$this->add_hooks();

		/**
		 * Admin dependencies those only works on admin side.
		 * like: metaboxes, settings panel etc.
		 */
		if ( is_admin() ) {
			$this->load_admin_dependencies();
			$this->add_admin_hooks();
		}
		/**
		 * Fires once the plugin has loaded (plugins_loaded, priority 20).
		 * Add-ons hooked later can check did_action( 'wpmozo_bna_loaded' ).
		 *
		 * @since n.e.x.t
		 * @param Mozo_Bna_Integration $integration The integration contract.
		 */
		do_action( 'wpmozo_bna_loaded', wpmozo_bna_integration() );
	}

	/**
	 * Get plugin options.
	 * 
	 * @since 1.19.0
	 *
	 * @return array plugin options array.
	 */
	public static function get_plugin_options() {
		if ( empty( self::$plugin_options ) ) {
			self::$plugin_options = get_option( WPMOZO_BNA_OPTION );
		}

		return self::$plugin_options;
	}

	/**
	 * Check if block is disabled.
	 */
	public static function get_deactivate_blocks( $need_array = true ) {
		$inactive_blocks = self::get_plugin_options()['wpmozo_inactive_blocks'] ?? [];
		if ( true === $need_array && ! is_array( $inactive_blocks ) ) {
			return explode( ',', $inactive_blocks );
		}
		return $inactive_blocks;
	}

	/**
	 * Add .json files as supported format in the uploader.
	 *
	 * @param array<string, string> $mimes Already supported mime types.
	 * @return array<string, string>
	 */
	public function wpmozo_custom_upload_mimes( $mimes ){
		// Remove any existing .json mime type to avoid conflicts.
		foreach ( $mimes as $ext => $type ) {
			if ( $ext === 'json' ) {
				unset( $mimes[ $ext ] );
			}
		}
		// Allow JSON files.
		$mimes['json'] = 'application/json';
		return $mimes;
	}

	/**
	 * Override theme json file data
	 *
	 * @param WP_Theme_JSON_Data $theme_json The instance of theme json file.
	 * @return WP_Theme_JSON_Data The instance with access to the modified data.
	 */
	public function wpmozo_override_theme_json( $theme_json ) {

		$json_data = $theme_json->get_data( $theme_json );

		if ( isset( $json_data['settings']['spacing']['defaultSpacingSizes'] ) ) {

			$default_spacing_sizes = $json_data['settings']['spacing']['defaultSpacingSizes'];
			if ( ! $default_spacing_sizes ) {

				if (
					! isset( $json_data['settings']['spacing']['spacingSizes'] ) ||
					empty( $json_data['settings']['spacing']['spacingSizes'] )
				) {

					$data = array(
						'version'  => 3,
						'settings' => array(
							'spacing' => array(
								'defaultSpacingSizes' => true,
							),
						),
					);

					$theme_json->update_with( $data );

				}

			}

		}

		return $theme_json;
	}
}
