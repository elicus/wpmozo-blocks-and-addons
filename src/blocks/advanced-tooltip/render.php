<?php
/**
 * @see https://github.com/WordPress/gutenberg/blob/trunk/docs/reference-guides/block-api/block-metadata.md#render
 */

use WPMOZO\BNA\Helpers\Mozo_Bna_Block_Helpers;

if ( ! defined( 'ABSPATH' ) ) {
	exit; // Exit if accessed directly.
}

$helpers = new Mozo_Bna_Block_Helpers();

// Get attributes safely
$trigger_element     = isset( $attributes['trigerElement'] ) ? $attributes['trigerElement'] : '';
$trigger_action      = isset( $attributes['trigerAction'] ) ? $attributes['trigerAction'] : '';
$entrance_animation  = isset( $attributes['entranceAnimation'] ) ? $attributes['entranceAnimation'] : 'fade';
$animation_duration  = isset( $attributes['animationDuration'] ) ? $attributes['animationDuration'] : '';
$showSpeechBubble    = isset( $attributes['showSpeechBubble'] ) ? boolval( $attributes['showSpeechBubble'] ) : false;
$make_interactive    = isset( $attributes['makeInteractiveTooltip'] ) ? boolval( $attributes['makeInteractiveTooltip'] ) : false;
$tooltip_width       = isset( $attributes['tooltipWidth'] ) ? $attributes['tooltipWidth'] : '';
$trigger_button_text = isset( $attributes['triggerButtonText'] ) ? $attributes['triggerButtonText'] : '';
$trigger_text        = isset( $attributes['triggerText'] ) ? $attributes['triggerText'] : '';
$icon                = isset( $attributes['icon'] ) ? $attributes['icon'] : '';
$image               = '';
if ( isset( $attributes['image'] ) && is_array( $attributes['image'] ) && isset( $attributes['image']['url'] ) ) {
	$image = $attributes['image']['url'];
} elseif ( isset( $attributes['image'] ) && is_string( $attributes['image'] ) ) {
	$image = $attributes['image'];
}
if ( ! empty( $entrance_animation ) && 'fade' !== $entrance_animation ) {
	wp_enqueue_style( 'wpmozo-tippy-animation-style', WPMOZO_BNA_ASSETS_DIR_URL . 'css/vendors/all-animation.css' );
}
// The <style> CSS is built from validated values (see Mozo_Bna_Block_Helpers::get_block_dynamic_style()).
echo wp_kses( $helpers::get_block_dynamic_style( 'advanced-tooltip', $attributes ), array( 'style' => array() ) ); ?>
<div <?php echo wp_kses_data( get_block_wrapper_attributes(array('class'=>'wpmozo-wrap-'.$attributes['ID'] . ' ' . 'wpmozo-advanced-tooltip' . ' ' .(isset($attributes['wrapCustomClass']) ? $attributes['wrapCustomClass'] : '' ) ) ) ); ?> id="block-<?php echo esc_attr($attributes['ID']); ?>">
	<div class="wpmozo_advanced_tooltip icon_">
		<div
			class="wpmozo_tooltip_trigger_element_wrap trigger_type_<?php echo esc_attr( $trigger_element ); ?>"
			data-trigger-action="<?php echo esc_attr( $trigger_action ); ?>"
			data-animation="<?php echo esc_attr( $entrance_animation ); ?>"
			data-duration="<?php echo esc_attr( $animation_duration ); ?>"
			data-speech-bubble="<?php if ( $showSpeechBubble === true ) {
				echo esc_attr("true");
			} else {
				echo esc_attr("false");
			} ?>"
			data-interactive="<?php if ( $make_interactive === true ) {
				echo esc_attr("true");
			} else {
				echo esc_attr("false");
			} ?>"
			data-tooltip-width="<?php echo esc_attr( $tooltip_width ); ?>"
			data-trigger-element="<?php echo esc_attr( $trigger_element ); ?>"
		>
			<?php
			if ( $trigger_element === 'button' && trim( $trigger_button_text ) ) :

				// Prepare icon HTML if needed
				$button_icon_html = '';
				$has_icon = ! empty( $attributes['buttonIconStyle'] ) && ! empty( $attributes['buttonIcon'] );
				if ( $has_icon ) {
					$button_icon_html = sprintf(
						'<i class="wpmozo-bna-icon %s"></i>',
						esc_attr( $attributes['buttonIcon'] )
					);
				}

				// Build button classes
				$button_classes = [
					'wpmozo-bna-button',
					'wpmozo_tooltip_trigger_element',
					'wpmozo_tooltip_trigger_button',
				];
				if ( ! empty( $attributes['buttonIconStyle'] ) && ! empty( $attributes['buttonIconOnHover'] ) ) {
					$button_classes[] = 'wpmozo-icon-on-hover';
				}
				$button_classes[] = (
					! empty( $attributes['buttonIconStyle'] )
					&& isset( $attributes['buttonIconPosition'] )
					&& $attributes['buttonIconPosition'] === 'before'
				) ? 'wpmozo-icon-at-before' : 'wpmozo-icon-at-after';

				// Determine URL and target
				$url    = ( isset( $attributes['trigerAction'] ) && $attributes['trigerAction'] === 'mouseenter' && ! empty( $attributes['triggerButtonUrl'] ) )
					? $attributes['triggerButtonUrl']
					: 'javascript:void(0)';
				$open_new_tab = ( isset( $attributes['trigerAction'], $attributes['buttonLinkTarget'] )
							&& $attributes['trigerAction'] === 'mouseenter'
							&& $attributes['buttonLinkTarget'] === 'external' );

				?>
				<div class="wpmozo-bna-button-wrap">
					<a href="<?php echo esc_url( $url ); ?>"<?php if ( $open_new_tab ) : ?> target="_blank"<?php endif; ?>
					   class="<?php echo esc_attr( implode( ' ', $button_classes ) ); ?>">
						<span class="wpmozo-bna-btn-text"><?php echo esc_html( $trigger_button_text ); ?></span>
						<?php echo wp_kses( $button_icon_html, array( 'i' => array( 'class' => true ) ) ); ?>
					</a>
				</div>
			<?php endif; ?>

			<?php if ( $trigger_element === 'image' && $image ) : ?>
				<img class="wpmozo_tooltip_trigger_element wpmozo_tooltip_trigger_image"
					 src="<?php echo esc_url( $image ); ?>" aria-expanded="false"/>
			<?php endif; ?>

			<?php if ( $trigger_element === 'icon' && $icon ) : ?>
				<i class="wpmozo_tooltip_trigger_element wpmozo_tooltip_trigger_icon <?php echo esc_attr( $icon ); ?>"></i>
			<?php endif; ?>

			<?php if ( $trigger_element === 'text' && $trigger_text ) : ?>
				<span
					class="wpmozo_tooltip_trigger_element wpmozo_tooltip_trigger_text"><?php echo esc_html( $trigger_text ); ?></span>
			<?php endif; ?>
		</div>
		<div class="wpmozo_advanced_tooltip_content_wrap tooltip-content" style="display: none">
			<div class="tooltip-inner-blocks">
				<?php
				/*
				 * $content is the inner blocks HTML that WordPress has already rendered
				 * (render_block() of each inner block), the same as core blocks such as
				 * core/group print it. Saved block markup is filtered by kses when the
				 * post is saved by a user without the unfiltered_html capability.
				 * wp_kses_post() is not used here because it would remove the <style>
				 * elements, SVG icons, embeds and forms of the nested blocks.
				 */
				echo $content; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped
				?>
			</div>
		</div>
	</div>
</div>
