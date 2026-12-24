<?php
/**
 * @wordpress-plugin
 * Plugin Name:       WPMozo Blocks and Addons
 * Plugin URI:        https://wpmozo.com/product/wpmozo-blocks-and-addons
 * Description:       WPMozo Blocks and Addons is a plugin designed to extend the functionality of the Block editor. It provides a variety of blocks to help you create interactive content in WordPress.
 * Version:           1.9.5
 * Requires at least: 6.6
 * Requires PHP:      7.4
 * Author:            Elicus
 * Author URI:        https://elicus.com
 * License:           GPL-2.0-or-later
 * License URI:       https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain:       wpmozo-blocks-and-addons
 * 
 * @link              https://elicus.com
 * @since             1.0.0
 * @package           WPMozo_Blocks_And_Addons
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit; // Exit if accessed directly.
}
define( 'WPMOZO_BNA_VERSION', '1.9.5' ); // Current plugin version.
define( 'WPMOZO_BNA_FILE', __FILE__ ); // Plugin main file.
define( 'WPMOZO_BNA_PLUGIN_DIR_PATH', plugin_dir_path( __FILE__ ) ); // Plugin dir path.
define( 'WPMOZO_BNA_PLUGIN_DIR_URL', plugin_dir_url( __FILE__ ) ); // Plugin dir url.
define( 'WPMOZO_BNA_INC_DIR_PATH', WPMOZO_BNA_PLUGIN_DIR_PATH . 'includes/' ); // Includes dir path.
define( 'WPMOZO_BNA_INC_DIR_URL', WPMOZO_BNA_PLUGIN_DIR_URL . 'includes/' ); // Includes dir url.
define( 'WPMOZO_BNA_ASSETS_DIR_PATH', WPMOZO_BNA_INC_DIR_PATH . 'assets/' ); // Assets dir path.
define( 'WPMOZO_BNA_ASSETS_DIR_URL', WPMOZO_BNA_INC_DIR_URL . 'assets/' ); // Assets dir url.
define( 'WPMOZO_BNA_OPTION', 'wpmozo-blocks-and-addons-option' ); // Option name.
define( 'WPMOZO_BNA_BASENAME', plugin_basename( __FILE__ ) ); // Plugin basename.

require_once WPMOZO_BNA_INC_DIR_PATH . 'class-mozo-bna-blocks-and-addons.php';

// "Deactivate options" page (choose whether deleting the plugin removes its settings).
if ( is_admin() ) {
	require_once WPMOZO_BNA_INC_DIR_PATH . 'admin/class-mozo-bna-deactivation.php';
}

/**
 * Runs on deactivation: clears caches only (settings and content are kept;
 * uninstall.php handles opt-in removal).
 *
 * @param bool $network_wide Whether the plugin is being network-deactivated.
 */
function wpmozo_bna_deactivate( $network_wide = false ) {
	require_once WPMOZO_BNA_INC_DIR_PATH . 'class-mozo-bna-data-cleanup.php';

	if ( $network_wide ) {
		Mozo_Bna_Data_Cleanup::for_each_site( array( 'Mozo_Bna_Data_Cleanup', 'clear_site_caches' ) );
	} else {
		Mozo_Bna_Data_Cleanup::clear_site_caches();
	}
}
register_deactivation_hook( __FILE__, 'wpmozo_bna_deactivate' );

/**
 * Runs on activation: reactivating cancels an earlier "Remove settings"
 * choice, so deleting the plugin later keeps everything unless the user
 * chooses it again in Deactivate options.
 */
function wpmozo_bna_activate() {
	require_once WPMOZO_BNA_INC_DIR_PATH . 'class-mozo-bna-data-cleanup.php';
	update_site_option( Mozo_Bna_Data_Cleanup::DELETE_ON_UNINSTALL_OPTION, 'no' );
}
register_activation_hook( __FILE__, 'wpmozo_bna_activate' );

/**
 * Uses the plugin version for the block stylesheets.
 *
 * WordPress adds the version from block.json to a block's stylesheet URL, and that number does not
 * change between releases, so browsers could keep an old stylesheet after an update.
 *
 * @since 1.9.5
 *
 * @param array $metadata Block metadata from block.json.
 * @return array
 */
function wpmozo_bna_block_style_version( $metadata ) {
	static $blocks_dir = null;
	if ( null === $blocks_dir ) {
		$real_path  = realpath( WPMOZO_BNA_PLUGIN_DIR_PATH . 'build/blocks' );
		$blocks_dir = $real_path ? trailingslashit( wp_normalize_path( $real_path ) ) : '';
	}
	if ( $blocks_dir && ! empty( $metadata['file'] ) && 0 === strpos( $metadata['file'], $blocks_dir ) ) {
		$metadata['version'] = WPMOZO_BNA_VERSION;
	}
	return $metadata;
}
add_filter( 'block_type_metadata', 'wpmozo_bna_block_style_version' );

/**
 * Registers the block using a `blocks-manifest.php` file, which improves the performance of block type registration.
 * Behind the scenes, it also registers all assets so they can be enqueued
 * through the block editor in the corresponding context.
 */
function wpmozo_bna_register_blocks() {
	/**
	 * Registers the block(s) metadata from the `blocks-manifest.php` and registers the block type(s)
	 * based on the registered block metadata.
	 * Added in WordPress 6.8 to simplify the block metadata registration process added in WordPress 6.7.
	 */
	if ( function_exists( 'wp_register_block_types_from_metadata_collection' ) ) {
		wp_register_block_types_from_metadata_collection( __DIR__ . '/build/blocks', __DIR__ . '/build/blocks-manifest.php' );
		return;
	}

	/**
	 * Registers the block(s) metadata from the `blocks-manifest.php` file.
	 * Added to WordPress 6.7 to improve the performance of block type registration.
	 */
	if ( function_exists( 'wp_register_block_metadata_collection' ) ) {
		wp_register_block_metadata_collection( __DIR__ . '/build/blocks', __DIR__ . '/build/blocks-manifest.php' );
	}
	/**
	 * Registers the block type(s) in the `blocks-manifest.php` file.
	 * The manifest keys are the block folder names inside build/blocks/.
	 */
	$manifest_data = require __DIR__ . '/build/blocks-manifest.php';
	foreach ( array_keys( $manifest_data ) as $block_type ) {
		register_block_type( __DIR__ . "/build/blocks/{$block_type}" );
	}
}

/**
 * Unregister blocks which are disabled in panel.
 */
function wpmozo_bna_unregister_disabled_blocks() {
	// Get the disabled blocks.
	$disabled_blocks = array_filter( Mozo_Bna_Blocks_And_Addons::get_deactivate_blocks() );
	$registry = WP_Block_Type_Registry::get_instance();
	foreach ( $disabled_blocks as $block ) {
		if ( $registry->is_registered( "wpmozo/{$block}" ) ) {
			unregister_block_type( "wpmozo/{$block}" );
		}
	}
}

/**
 * Registers the block category
 */
function wpmozo_add_block_category($categories) {
	return array_merge(  $categories, array(
		array( 'slug' => 'wpmozo', 'title' => __( 'WPMozo', 'wpmozo-blocks-and-addons' ) )
	) );
}
add_filter( 'block_categories_all', 'wpmozo_add_block_category');
add_action( 'init', 'wpmozo_bna_register_blocks' );
add_action( 'init', 'wpmozo_bna_unregister_disabled_blocks', 50 );

/**
 * Runs init class which loads all the necessory resources
 *
 */
if( ! function_exists( "wpmozo_bna_run_init_class" ) ){
	function wpmozo_bna_run_init_class() {
		$wpmozo_bna = Mozo_Bna_Blocks_And_Addons::instance();
		$wpmozo_bna->run();
	}
	add_action( 'plugins_loaded', 'wpmozo_bna_run_init_class', 20 );
}
