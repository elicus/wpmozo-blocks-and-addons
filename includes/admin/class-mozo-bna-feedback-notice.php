<?php
/**
 * Review and email notice.
 *
 * One dismissible admin notice, shown 7 days after activation, only on the
 * Plugins screen and on this plugin's settings page, only to users who can
 * manage options:
 * - Line 1 asks for a review on WordPress.org (no incentive).
 * - Line 2 offers opt-in email tips. Nothing is sent anywhere until the
 *   user clicks "Send me tips"; the request is made server-side.
 *
 * Dismissal rules (per site, not per user):
 * - "Maybe later" and the notice's own X hide it for 30 days. Dismissing
 *   it again after it comes back hides it forever, so it is shown at most
 *   twice.
 * - "I already did" and "Don't ask again" hide it forever.
 * - Once the email part is done, line 2 is never shown again.
 *
 * Both options are removed when the plugin is deleted
 * (see Mozo_Bna_Data_Cleanup::remove_notice_state()).
 *
 * @link       https://elicus.com
 * @since      1.10.0
 * @package    WPMozo_Blocks_And_Addons
 * @subpackage WPMozo_Blocks_And_Addons/includes/admin
 */

// If this file is called directly, abort.
if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

if ( ! class_exists( 'Mozo_Bna_Feedback_Notice' ) ) {
	class Mozo_Bna_Feedback_Notice {

		/** Option: activation timestamp. Same value as Mozo_Bna_Data_Cleanup::ACTIVATED_AT_OPTION. */
		const ACTIVATED_AT_OPTION = 'wpmozo_bna_activated_at';

		/** Option: notice state. Same value as Mozo_Bna_Data_Cleanup::NOTICE_STATE_OPTION. */
		const STATE_OPTION = 'wpmozo_bna_feedback_notice';

		const NONCE_ACTION     = 'wpmozo_bna_feedback_notice';
		const DISMISS_ACTION   = 'wpmozo_bna_dismiss_notice';
		const SUBSCRIBE_ACTION = 'wpmozo_bna_subscribe';
		const CAPABILITY       = 'manage_options';
		const PLUGIN_SLUG      = 'wpmozo-blocks-and-addons';
		const REVIEW_URL       = 'https://wordpress.org/support/plugin/wpmozo-blocks-and-addons/reviews/#new-post';
		const SUBSCRIBE_URL    = 'https://wpmozo.com/wp-json/wpmozo/v1/subscribe';
		const PRIVACY_URL      = 'https://wpmozo.com/privacy-policy/';
		const SHOW_AFTER       = 7 * DAY_IN_SECONDS;
		const SNOOZE_FOR       = 30 * DAY_IN_SECONDS;

		/** Screens where the notice may appear. */
		const SCREENS = array( 'plugins', 'toplevel_page_wpmozo-blocks-and-addons' );

		/**
		 * Register hooks.
		 */
		public function __construct() {
			add_action( 'admin_init', array( __CLASS__, 'maybe_set_activation_time' ) );
			add_action( 'admin_notices', array( __CLASS__, 'render' ) );
			add_action( 'admin_enqueue_scripts', array( __CLASS__, 'enqueue' ) );
			add_action( 'wp_ajax_' . self::DISMISS_ACTION, array( __CLASS__, 'ajax_dismiss' ) );
			add_action( 'wp_ajax_' . self::SUBSCRIBE_ACTION, array( __CLASS__, 'ajax_subscribe' ) );
		}

		/**
		 * Store the activation time if it is missing (activation hook, or
		 * sites that updated the plugin without activating it).
		 *
		 * @return void
		 */
		public static function maybe_set_activation_time() {
			if ( false === get_option( self::ACTIVATED_AT_OPTION, false ) ) {
				add_option( self::ACTIVATED_AT_OPTION, time(), '', false );
			}
		}

		/**
		 * Current state, with defaults.
		 *
		 * @return array{review: string, later_until: int, email_done: bool}
		 */
		private static function get_state() {
			$state = get_option( self::STATE_OPTION, array() );
			$state = is_array( $state ) ? $state : array();

			return array(
				'review'      => isset( $state['review'] ) && in_array( $state['review'], array( 'later', 'never' ), true ) ? $state['review'] : '',
				'later_until' => isset( $state['later_until'] ) ? absint( $state['later_until'] ) : 0,
				'email_done'  => ! empty( $state['email_done'] ),
			);
		}

		/**
		 * Save the state.
		 *
		 * @param array $state State.
		 * @return void
		 */
		private static function save_state( $state ) {
			if ( false === get_option( self::STATE_OPTION, false ) ) {
				add_option( self::STATE_OPTION, $state, '', false );
			} else {
				update_option( self::STATE_OPTION, $state );
			}
		}

		/**
		 * Whether the notice should show on the current screen.
		 *
		 * @return bool
		 */
		private static function should_show() {
			if ( ! current_user_can( self::CAPABILITY ) ) {
				return false;
			}

			$screen = function_exists( 'get_current_screen' ) ? get_current_screen() : null;
			if ( ! $screen || ! in_array( $screen->id, self::SCREENS, true ) ) {
				return false;
			}

			$activated_at = absint( get_option( self::ACTIVATED_AT_OPTION, 0 ) );
			if ( ! $activated_at || time() < $activated_at + self::SHOW_AFTER ) {
				return false;
			}

			$state = self::get_state();
			if ( 'never' === $state['review'] ) {
				return false;
			}

			return time() >= $state['later_until'];
		}

		/**
		 * Enqueue the notice script where the notice is shown.
		 *
		 * @return void
		 */
		public static function enqueue() {
			if ( ! self::should_show() ) {
				return;
			}

			wp_enqueue_script(
				'wpmozo-bna-feedback-notice',
				WPMOZO_BNA_INC_DIR_URL . 'admin/assets/js/wpmozo-feedback-notice.js',
				array(),
				WPMOZO_BNA_VERSION,
				true
			);

			wp_localize_script(
				'wpmozo-bna-feedback-notice',
				'wpmozoBnaFeedbackNotice',
				array(
					'ajaxUrl'         => admin_url( 'admin-ajax.php' ),
					'nonce'           => wp_create_nonce( self::NONCE_ACTION ),
					'dismissAction'   => self::DISMISS_ACTION,
					'subscribeAction' => self::SUBSCRIBE_ACTION,
					'done'            => __( 'Done. Check your inbox.', 'wpmozo-blocks-and-addons' ),
					'invalidEmail'    => __( 'Please enter a valid email address.', 'wpmozo-blocks-and-addons' ),
					'error'           => __( 'Something went wrong. Please try again later.', 'wpmozo-blocks-and-addons' ),
				)
			);
		}

		/**
		 * Print the notice.
		 *
		 * @return void
		 */
		public static function render() {
			if ( ! self::should_show() ) {
				return;
			}

			$state = self::get_state();
			?>
			<div class="notice notice-info is-dismissible wpmozo-bna-feedback-notice">
				<p><?php esc_html_e( 'Enjoying WPMozo Blocks and Addons? A review on WordPress.org helps us a lot.', 'wpmozo-blocks-and-addons' ); ?></p>
				<p>
					<a class="button button-primary" href="<?php echo esc_url( self::REVIEW_URL ); ?>" target="_blank" rel="noopener noreferrer"><?php esc_html_e( 'Leave a review', 'wpmozo-blocks-and-addons' ); ?></a>
					<button type="button" class="button" data-wpmozo-bna-dismiss="later"><?php esc_html_e( 'Maybe later', 'wpmozo-blocks-and-addons' ); ?></button>
					<button type="button" class="button" data-wpmozo-bna-dismiss="never"><?php esc_html_e( 'I already did', 'wpmozo-blocks-and-addons' ); ?></button>
					<button type="button" class="button" data-wpmozo-bna-dismiss="never"><?php esc_html_e( "Don't ask again", 'wpmozo-blocks-and-addons' ); ?></button>
				</p>
				<?php if ( ! $state['email_done'] ) : ?>
					<div class="wpmozo-bna-feedback-email">
						<p><?php esc_html_e( 'Want setup tips and release news for WPMozo Blocks and Addons by email?', 'wpmozo-blocks-and-addons' ); ?></p>
						<form class="wpmozo-bna-feedback-form" novalidate>
							<p>
								<label class="screen-reader-text" for="wpmozo-bna-feedback-email-field"><?php esc_html_e( 'Email address', 'wpmozo-blocks-and-addons' ); ?></label>
								<input type="email" id="wpmozo-bna-feedback-email-field" class="regular-text" name="email" value="" autocomplete="email" required />
								<button type="submit" class="button"><?php esc_html_e( 'Send me tips', 'wpmozo-blocks-and-addons' ); ?></button>
							</p>
							<p class="description"><?php esc_html_e( 'One or two emails a month. Unsubscribe any time.', 'wpmozo-blocks-and-addons' ); ?></p>
							<p class="description">
								<?php
								printf(
									/* translators: %s: link to the wpmozo.com privacy policy. */
									esc_html__( 'Clicking "Send me tips" sends this email address, your site\'s URL and the plugin version to wpmozo.com. %s', 'wpmozo-blocks-and-addons' ),
									'<a href="' . esc_url( self::PRIVACY_URL ) . '" target="_blank" rel="noopener noreferrer">' . esc_html__( 'Privacy policy', 'wpmozo-blocks-and-addons' ) . '</a>'
								);
								?>
							</p>
							<p class="wpmozo-bna-feedback-error" role="alert" hidden></p>
						</form>
					</div>
				<?php endif; ?>
			</div>
			<?php
		}

		/**
		 * Verify nonce and capability for both AJAX actions.
		 *
		 * @return void
		 */
		private static function verify_request() {
			check_ajax_referer( self::NONCE_ACTION, 'nonce' );

			if ( ! current_user_can( self::CAPABILITY ) ) {
				wp_send_json_error( null, 403 );
			}
		}

		/**
		 * AJAX: "Maybe later" / X (snooze, then never) and "never".
		 *
		 * @return void
		 */
		public static function ajax_dismiss() {
			self::verify_request();

			$type  = isset( $_POST['type'] ) ? sanitize_key( wp_unslash( $_POST['type'] ) ) : '';
			$state = self::get_state();

			if ( 'later' === $type && '' === $state['review'] ) {
				$state['review']      = 'later';
				$state['later_until'] = time() + self::SNOOZE_FOR;
			} elseif ( 'later' === $type || 'never' === $type ) {
				// A second "later" (after the snooze) means never.
				$state['review'] = 'never';
			} else {
				wp_send_json_error( null, 400 );
			}

			self::save_state( $state );
			wp_send_json_success();
		}

		/**
		 * AJAX: subscribe the given email via the wpmozo.com endpoint.
		 *
		 * @return void
		 */
		public static function ajax_subscribe() {
			self::verify_request();

			$email = isset( $_POST['email'] ) ? sanitize_email( wp_unslash( $_POST['email'] ) ) : '';
			if ( ! is_email( $email ) ) {
				wp_send_json_error( array( 'code' => 'invalid_email' ), 400 );
			}

			$response = wp_remote_post(
				self::SUBSCRIBE_URL,
				array(
					'timeout'     => 15,
					'headers'     => array(
						'Content-Type' => 'application/json',
						'Accept'       => 'application/json',
					),
					'body'        => wp_json_encode(
						array(
							'email'          => $email,
							'plugin'         => self::PLUGIN_SLUG,
							'plugin_version' => WPMOZO_BNA_VERSION,
							'site'           => home_url(),
						)
					),
					'data_format' => 'body',
				)
			);

			if ( is_wp_error( $response ) || 200 !== (int) wp_remote_retrieve_response_code( $response ) ) {
				wp_send_json_error( array( 'code' => 'request_failed' ), 502 );
			}

			$body = json_decode( wp_remote_retrieve_body( $response ), true );
			if ( ! is_array( $body ) || true !== ( isset( $body['ok'] ) ? $body['ok'] : null ) ) {
				wp_send_json_error( array( 'code' => 'request_failed' ), 502 );
			}

			$state               = self::get_state();
			$state['email_done'] = true;
			self::save_state( $state );

			wp_send_json_success();
		}
	}
}

return new Mozo_Bna_Feedback_Notice();
