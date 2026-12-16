<?php
/**
 * The file that handles plugin's,
 * admin side functionality.
 *
 * @link       https://elicus.com
 * @since      1.1.0
 * @package    WPMozo_Blocks_And_Addons
 * @subpackage WPMozo_Blocks_And_Addons/admin
 */

// If this file is called directly, abort.
if ( ! defined( 'WPINC' ) ) {
	die;
}

class Mozo_Bna_Admin {

	// Construction.
	public function __construct() {
		// Add custom metaboxes.
		add_action( 'add_meta_boxes', array( __class__, 'add_custom_metaboxes' ), 50 );

		// Save metaboxes.
		add_action( 'save_post', array( __class__, 'save_testimonial_meta_fields' ) );
		add_action( 'save_post', array( __class__, 'save_team_member_meta_fields' ) );
		add_action( 'save_post', array( __class__, 'save_portfolio_meta_fields' ) );
		add_filter( 'plugin_action_links_' . WPMOZO_BNA_BASENAME,  array( __class__, 'plugin_action_links' ) );
		if(defined('WPMOZO_BNA_PRO_BASENAME')){
			add_filter( 'plugin_action_links_' . WPMOZO_BNA_BASENAME, array( __class__,  'wpmozo_remove_upgrade_action_links' ), 50 );
		}
	}

	/**
	 * Add custom metaboxes.
	 *
	 * @since  1.1.0
	 */
	public static function add_custom_metaboxes() {

		if ( ! self::meta_box_exists( 'wpmozo_ae_testimonial_metabox', 'wpmozoae-testimonial', 'normal' ) ) {
			add_meta_box(
				'wpmozo_ae_testimonial_metabox',
				self::metabox_icon() . esc_html__( 'Testimonial Meta Fields', 'wpmozo-blocks-and-addons' ),
				array( __class__, 'testimonial_metabox_callback' ),
				'wpmozoae-testimonial',
				'normal',
				'high'
			);
		}

		if ( ! self::meta_box_exists( 'wpmozo_ae_team_member_metabox', 'wpmozoae-team-member', 'normal' ) ) {
			add_meta_box(
				'wpmozo_ae_team_member_metabox',
				self::metabox_icon() . esc_html__( 'Team Member Information', 'wpmozo-blocks-and-addons' ),
				array( __class__, 'team_member_metabox_callback' ),
				'wpmozoae-team-member',
				'normal',
				'high'
			);
		}

		if ( ! self::meta_box_exists( 'wpmozo_ae_portfolio_metabox', 'wpmozoae-portfolio', 'normal' ) ) {
			add_meta_box(
				'wpmozo_ae_portfolio_metabox',
				self::metabox_icon() . esc_html__( 'Portfolio Details', 'wpmozo-blocks-and-addons' ),
				array( __class__, 'portfolio_metabox_callback' ),
				'wpmozoae-portfolio',
				'normal',
				'high'
			);
		}
	}

	/**
	 * Plugin icon shown before the metabox titles.
	 *
	 * @since 1.9.4
	 *
	 * @return string
	 */
	private static function metabox_icon() {
		return '<img class="wpmozo_ae_meta_image" src="' . esc_url( WPMOZO_BNA_ASSETS_DIR_URL . 'images/favicon-for-wpmozo-addons-for-blocks.png' ) . '" alt="" />';
	}

	/**
	 * Testimonial metaboxes form/fields.
	 *
	 * @since  1.1.0
	 */
	public static function testimonial_metabox_callback() {
		require_once WPMOZO_BNA_INC_DIR_PATH . 'admin/metaboxes/mozo-bna-testimonial.php';
	}

	/**
	 * Testimonial metaboxes form/fields.
	 *
	 * @since  1.6.0
	 */
	public static function team_member_metabox_callback() {
		require_once WPMOZO_BNA_INC_DIR_PATH . 'admin/metaboxes/mozo-bna-team-member.php';
	}

	/**
	 * Portfolio metaboxes form/fields.
	 *
	 * @since  1.8.0
	 */
	public static function portfolio_metabox_callback() {
		require_once WPMOZO_BNA_INC_DIR_PATH . 'admin/metaboxes/mozo-bna-portfolio.php';
	}

	/**
	 * Save testimonial metaboxes.
	 *
	 * @since  1.1.0
	 */
	public static function save_testimonial_meta_fields( $post_id ) {
		// doing an auto save.
		if ( defined( 'DOING_AUTOSAVE' ) && DOING_AUTOSAVE ) {
			return;
		}
		// verify nonce.
		if ( ! isset( $_POST['wpmozo_testimonial_metabox_nonce'] ) || ! wp_verify_nonce( sanitize_key( wp_unslash( $_POST['wpmozo_testimonial_metabox_nonce'] ) ), 'wpmozo_metaboxes_nonce' ) ) {
			return;
		}
		// if current user can not edit the post.
		if ( ! current_user_can( 'edit_post', $post_id ) ) {
			return;
		}

		$fields = array(
			'wpmozo_ae_testimonial_author_name',
			'wpmozo_ae_testimonial_author_email',
			'wpmozo_ae_testimonial_author_designation',
			'wpmozo_ae_testimonial_author_company',
			'wpmozo_ae_testimonial_author_company_url',
			'wpmozo_ae_testimonial_author_rating',
		);

		foreach ( $fields as $field ) {
			if ( isset( $_POST[ $field ] ) ) {
				${$field} = sanitize_text_field( wp_unslash( $_POST[ $field ] ) );
				update_post_meta( $post_id, $field, ${$field} );
			}
		}
	}

	/**
	 * Save team member metaboxes.
	 *
	 * @since  1.6.0
	 */
	public static function save_team_member_meta_fields( $post_id ) {
		// doing an auto save.
		if ( defined( 'DOING_AUTOSAVE' ) && DOING_AUTOSAVE ) {
			return;
		}
		// verify nonce.
		if ( ! isset( $_POST['wpmozo_team_member_metabox_nonce'] ) || ! wp_verify_nonce( sanitize_key( wp_unslash( $_POST['wpmozo_team_member_metabox_nonce'] ) ), 'wpmozo_metaboxes_nonce' ) ) {
			return;
		}
		// if current user can not edit the post.
		if ( ! current_user_can( 'edit_post', $post_id ) ) {
			return;
		}

		$fields = array(
			'wpmozo_ae_team_member_short_desc',
			'wpmozo_ae_team_member_designation',
			'wpmozo_ae_team_member_email',
			'wpmozo_ae_team_member_phone',
			'wpmozo_ae_team_member_website',
			'wpmozo_ae_team_member_facebook',
			'wpmozo_ae_team_member_twitter',
			'wpmozo_ae_team_member_linkedin',
			'wpmozo_ae_team_member_instagram',
			'wpmozo_ae_team_member_youtube',
		);

		foreach ( $fields as $field ) {
			if ( isset( $_POST[ $field ] ) ) {
				${$field} = sanitize_text_field( wp_unslash( $_POST[ $field ] ) );
				update_post_meta( $post_id, $field, ${$field} );
			}
		}


		// Skill value.
		if ( ! empty( $_POST['wpmozo_ae_team_member_skills'] ) && is_array( $_POST['wpmozo_ae_team_member_skills'] ) ) {

			// Fetch existing skills from the database
			$existing_titles = get_post_meta( $post_id, 'wpmozo_ae_team_member_skills', true );
			$existing_values = get_post_meta( $post_id, 'wpmozo_ae_team_member_skills_value', true );

			// Parse them into arrays, if possible
			$existing_titles_array = !empty($existing_titles) ? array_map('trim', explode(',', $existing_titles)) : array();
			$existing_values_array = !empty($existing_values) ? array_map('trim', explode(',', $existing_values)) : array();

			// Prepare new arrays by appending $_POST values
			$skills_input = map_deep( wp_unslash( $_POST['wpmozo_ae_team_member_skills'] ), 'sanitize_text_field' );

			$new_titles_array = array();
			$new_values_array = array();

			foreach ( $skills_input as $skill ) {
				if ( isset($skill['title']) && $skill['title'] !== '' ) {
					$new_titles_array[] = sanitize_text_field($skill['title']);
				}
				if ( isset($skill['value']) && $skill['value'] !== '' ) {
					$new_values_array[] = sanitize_text_field($skill['value']);
				}
			}

			// Merge existing with new (if you want to append; or you can replace entirely if that's the logic)
			$merged_titles = array_merge($existing_titles_array, $new_titles_array);
			$merged_values = array_merge($existing_values_array, $new_values_array);

			// Clean empty items
			$merged_titles = array_filter(array_map('trim', $merged_titles), function($val){ return $val !== ''; });
			$merged_values = array_filter(array_map('trim', $merged_values), function($val){ return $val !== ''; });

			if ( ! empty( $merged_titles ) ) {
				update_post_meta( $post_id, 'wpmozo_ae_team_member_skills', implode( ', ', $merged_titles ) );
			} else {
				delete_post_meta( $post_id, 'wpmozo_ae_team_member_skills' );
			}

			if ( ! empty( $merged_values ) ) {
				update_post_meta( $post_id, 'wpmozo_ae_team_member_skills_value', implode( ', ', $merged_values ) );
			} else {
				delete_post_meta( $post_id, 'wpmozo_ae_team_member_skills_value' );
			}
		} else {
			delete_post_meta( $post_id, 'wpmozo_ae_team_member_skills' );
			delete_post_meta( $post_id, 'wpmozo_ae_team_member_skills_value' );
		}
	}

	/**
	 * Save portfolio metaboxes.
	 *
	 * @since  1.8.0
	 */
	public static function save_portfolio_meta_fields( $post_id ) {
		// doing an auto save.
		if ( defined( 'DOING_AUTOSAVE' ) && DOING_AUTOSAVE ) {
			return;
		}
		// verify nonce.
		if ( ! isset( $_POST['wpmozo_portfolio_metabox_nonce'] ) || ! wp_verify_nonce( sanitize_key( wp_unslash( $_POST['wpmozo_portfolio_metabox_nonce'] ) ), 'wpmozo_metaboxes_nonce' ) ) {
			return;
		}
		// if current user can not edit the post.
		if ( ! current_user_can( 'edit_post', $post_id ) ) {
			return;
		}

		if ( isset( $_POST['wpmozo_ae_portfolio_project_url'] ) ) {
			$project_url = esc_url_raw( wp_unslash( $_POST['wpmozo_ae_portfolio_project_url'] ) );
			update_post_meta( $post_id, 'wpmozo_ae_portfolio_project_url', $project_url );
		}
	}

	/**
	 * Check metabox exists.
	 *
	 * @since  1.6.1
	 */
	public static function meta_box_exists( $id, $screen = null, $context = 'advanced' ) {
		global $wp_meta_boxes;

		if ( ! isset( $screen ) ) {
			$screen = get_current_screen()->id;
		}

		return isset( $wp_meta_boxes[ $screen ][ $context ]['default'][ $id ] )
		       || isset( $wp_meta_boxes[ $screen ][ $context ]['high'][ $id ] )
		       || isset( $wp_meta_boxes[ $screen ][ $context ]['core'][ $id ] )
		       || isset( $wp_meta_boxes[ $screen ][ $context ]['low'][ $id ] );
	}
	/**
	 * Displays Settings link on plugin page
	 *
	 * @since    1.6.1
	 */
	public static function plugin_action_links( $links ) {
		$links['wpmozo_settings'] = '<a href="' . esc_url( admin_url( 'admin.php?page=wpmozo-blocks-and-addons' ) ) . '">' . esc_html__( 'Settings', 'wpmozo-blocks-and-addons' ) . '</a>';
		
		$upgrade_text = esc_html__( 'Upgrade To Pro', 'wpmozo-blocks-and-addons' );

		$links['wpmozo_upgrade_to_pro'] = sprintf( '<a href="%1$s" target="_blank" class="wpmozo_bna_upgrade">%2$s</a>', 'https://wpmozoblocks.com/pricing/', $upgrade_text );
		
		return $links;
	}
	/**
	 * Remove Plugin action links.
	 *
	 * Removew upgrade action links from the plugin list table
	 *
	 * @since 2.0.0
	 * @access public
	 *
	 * @param array $links An array of plugin action links.
	 *
	 * @return array An array of plugin action links.
	 */
	public static function wpmozo_remove_upgrade_action_links( $links ) {
		unset($links['wpmozo_upgrade_to_pro']);
		return $links;
	}
}

require_once WPMOZO_BNA_INC_DIR_PATH . 'admin/class-mozo-bna-starter-sites.php';

return new Mozo_Bna_Admin();
