<?php

namespace WPMOZO\BNA\Helpers;

/**
 * Trait class, handles the helper functions.
 * @link       https://elicus.com
 * @since      1.5.0
 * @package    WPMozo_Blocks_And_Addons
 * @subpackage WPMozo_Blocks_And_Addons/includes
 */

// If this file is called directly, abort.
if ( ! defined( 'WPINC' ) ) {
	die;
}

class Mozo_Bna_Block_Helpers {

	/**
	 * Get block dynamic style.
	 *
	 * @param string module name/slug/folder name.
	 * @param array attributes of module.
	 *
	 * @return string style for the module
	 * @since 1.1.0
	 */
	public static function get_block_dynamic_style( $module, $attributes ) {

		// Check in pro funtion first.
		if ( defined( 'WPMOZO_BNA_PRO_PLUGIN_DIR' ) && file_exists( WPMOZO_BNA_PRO_PLUGIN_DIR . 'includes/templates/block-' . esc_attr( $module ) . '/dynamic-style.php' ) ) {
			include WPMOZO_BNA_PRO_PLUGIN_DIR . 'includes/templates/block-' . esc_attr( $module ) . '/dynamic-style.php';
		}
		
		// Check in lite version.
		if ( file_exists( WPMOZO_BNA_PLUGIN_DIR_PATH . 'includes/templates/block-' . esc_attr( $module ) . '/dynamic-style.php' ) ) {
			include WPMOZO_BNA_PLUGIN_DIR_PATH . 'includes/templates/block-' . esc_attr( $module ) . '/dynamic-style.php';
		}

		// Lite templates use the plugin prefix; older templates (Pro) use the unprefixed name.
		$module_slug       = str_replace( '-', '_', $module );
		$callback_function = 'wpmozo_bna_' . $module_slug . '_generate_dynamic_style';
		if ( ! function_exists( $callback_function ) ) {
			$callback_function = $module_slug . '_generate_dynamic_style';
		}
		if ( function_exists( $callback_function ) ) {
			// The block ID is used in CSS selectors: without a safe ID, print no style.
			if ( ! is_array( $attributes ) || ( isset( $attributes['ID'] ) && ! self::is_valid_block_id( $attributes['ID'] ) ) ) {
				return '';
			}

			// Build the CSS from validated values only; the block markup keeps the original attributes.
			return self::sanitize_style_output( $callback_function( self::sanitize_style_attributes( $attributes ) ) );
		}

		return '';
	}

	/**
	 * Allowed HTML for the output of the dynamic (render.php) blocks.
	 *
	 * Used with wp_kses() when a render callback's markup is echoed: the post
	 * HTML allowed by WordPress, plus the elements and attributes these blocks
	 * output themselves: the block's <style> element (its CSS is built from
	 * validated values, see get_block_dynamic_style()), inline SVG icons, and
	 * the RDFa / microdata attributes of the Breadcrumb block.
	 *
	 * @since 1.9.4
	 *
	 * @return array Allowed HTML elements and attributes for wp_kses().
	 */
	public static function get_allowed_block_html() {
		static $allowed = null;

		if ( null !== $allowed ) {
			return $allowed;
		}

		$allowed = wp_kses_allowed_html( 'post' );

		$structured_data = array(
			'property'  => true,
			'typeof'    => true,
			'vocab'     => true,
			'itemprop'  => true,
			'itemscope' => true,
			'itemtype'  => true,
		);
		$svg_presentation = array(
			'class'           => true,
			'fill'            => true,
			'fill-rule'       => true,
			'clip-rule'       => true,
			'stroke'          => true,
			'stroke-width'    => true,
			'stroke-linecap'  => true,
			'stroke-linejoin' => true,
			'transform'       => true,
		);

		$extra = array(
			'style'    => array(),
			'meta'     => array( 'content' => true ) + $structured_data,
			'a'        => $structured_data,
			'ol'       => $structured_data,
			'ul'       => $structured_data,
			'li'       => $structured_data,
			'span'     => $structured_data,
			'div'      => $structured_data,
			'img'      => array(
				'aria-expanded' => true,
				'decoding'      => true,
				'loading'       => true,
				'fetchpriority' => true,
				'sizes'         => true,
				'srcset'        => true,
			),
			'svg'      => array(
				'xmlns'       => true,
				'viewbox'     => true,
				'width'       => true,
				'height'      => true,
				'aria-hidden' => true,
				'focusable'   => true,
				'role'        => true,
			) + $svg_presentation,
			'g'        => $svg_presentation,
			'path'     => array( 'd' => true ) + $svg_presentation,
			'circle'   => array( 'cx' => true, 'cy' => true, 'r' => true ) + $svg_presentation,
			'rect'     => array( 'x' => true, 'y' => true, 'width' => true, 'height' => true, 'rx' => true, 'ry' => true ) + $svg_presentation,
			'polygon'  => array( 'points' => true ) + $svg_presentation,
			'polyline' => array( 'points' => true ) + $svg_presentation,
			'line'     => array( 'x1' => true, 'y1' => true, 'x2' => true, 'y2' => true ) + $svg_presentation,
		);

		foreach ( $extra as $tag => $attributes ) {
			$allowed[ $tag ] = array_merge( $allowed[ $tag ] ?? array(), $attributes );
		}

		return $allowed;
	}

	/**
	 * HTML allowed in the rendered inner blocks of a container block.
	 *
	 * Same as get_allowed_block_html(), plus the <iframe> that core/embed
	 * blocks print for providers such as YouTube and Vimeo. <script> is not
	 * allowed.
	 *
	 * @since 1.9.4
	 *
	 * @return array
	 */
	public static function get_allowed_inner_blocks_html() {
		static $allowed = null;

		if ( null !== $allowed ) {
			return $allowed;
		}

		$allowed           = self::get_allowed_block_html();
		$allowed['iframe'] = array(
			'src'             => true,
			'title'           => true,
			'width'           => true,
			'height'          => true,
			'frameborder'     => true,
			'allow'           => true,
			'allowfullscreen' => true,
			'loading'         => true,
			'referrerpolicy'  => true,
			'sandbox'         => true,
			'class'           => true,
			'style'           => true,
		);

		return $allowed;
	}

	/**
	 * Add animation-duration to the CSS properties wp_kses() keeps in style attributes.
	 *
	 * Hooked to "safe_style_css" only while a block's own markup is escaped.
	 *
	 * @since 1.9.4
	 *
	 * @param array $properties Allowed CSS properties.
	 *
	 * @return array
	 */
	public static function allow_animation_style( $properties ) {
		$properties[] = 'animation-duration';

		return $properties;
	}

	/**
	 * Check a block ID before it is used in a CSS selector or element ID.
	 *
	 * Block IDs are generated by the editor (letters, digits, "-" and "_").
	 *
	 * @since 1.9.4
	 *
	 * @param mixed $id Block ID attribute.
	 *
	 * @return bool True when the ID only contains letters, digits, "-" and "_".
	 */
	public static function is_valid_block_id( $id ) {
		return ( is_string( $id ) || is_int( $id ) ) && 1 === preg_match( '/^[A-Za-z0-9_-]+$/', (string) $id );
	}

	/**
	 * Check one CSS value coming from a block attribute.
	 *
	 * A CSS value never needs "{", "}", ";", "<", ">", "\" or a comment, and the
	 * block settings never produce url(), expression(), @import or javascript:.
	 * A value that contains any of them could end the declaration or the rule and
	 * add CSS of its own, so it is rejected as a whole.
	 *
	 * @since 1.9.4
	 *
	 * @param string $value Raw value.
	 *
	 * @return bool True when the value is safe to place inside a declaration.
	 */
	public static function is_safe_css_value( $value ) {
		if ( preg_match( '#[{};<>\\\\]|/\*|\*/#', $value ) ) {
			return false;
		}

		return ! preg_match( '/url\s*\(|expression\s*\(|@import|javascript\s*:/i', $value );
	}

	/**
	 * Validate every string in the block attributes before the dynamic style
	 * templates insert them into CSS.
	 *
	 * Unsafe strings become empty, so the template skips that declaration.
	 * Numbers, booleans and safe strings are returned unchanged.
	 *
	 * @since 1.9.4
	 *
	 * @param array $attributes Block attributes.
	 *
	 * @return array Attributes that are safe to use in CSS.
	 */
	public static function sanitize_style_attributes( $attributes ) {
		foreach ( $attributes as $key => $value ) {
			if ( is_array( $value ) ) {
				$attributes[ $key ] = self::sanitize_style_attributes( $value );
			} elseif ( is_string( $value ) && ! self::is_safe_css_value( $value ) ) {
				$attributes[ $key ] = '';
			}
		}

		return $attributes;
	}

	/**
	 * Make a dynamic <style> block safe to print.
	 *
	 * The dynamic-style templates build CSS from block attributes. Valid CSS never
	 * needs a "<", so removing it from the CSS makes it impossible for a saved
	 * attribute to close the </style> element and inject HTML or scripts.
	 *
	 * @param mixed $output The "<style>...</style>" markup returned by a template.
	 *
	 * @return string Safe "<style>...</style>" markup, or an empty string.
	 */
	public static function sanitize_style_output( $output ) {
		if ( ! is_string( $output ) || '' === trim( $output ) ) {
			return '';
		}

		// Opening tag at the start, closing tag at the end: everything in between is CSS.
		if ( preg_match( '#^\s*(<style\b[^<>]*>)(.*)</style>\s*$#is', $output, $matches ) ) {
			return $matches[1] . self::sanitize_css( $matches[2] ) . '</style>';
		}

		// Not a style block: never print markup from it.
		return self::sanitize_css( $output );
	}

	/**
	 * Remove anything from a CSS string that could end a <style> element.
	 *
	 * @param string $css CSS rules.
	 *
	 * @return string CSS without any "<" character.
	 */
	public static function sanitize_css( $css ) {
		return is_string( $css ) ? str_replace( '<', '', $css ) : '';
	}

	/**
	 * Sanitize a single CSS property value coming from block attributes.
	 *
	 * Allows normal values such as 16px, 1.5, #3d3eed, rgba(0,0,0,.5),
	 * calc(10px + 2%), var(--wp--preset--color--primary) or var:preset|spacing|40,
	 * but removes characters that could end the declaration, the rule or the
	 * <style> element, and drops values that try to run code or load other CSS.
	 *
	 * @param mixed $value Raw value.
	 *
	 * @return string Safe value, or an empty string when the value is not usable.
	 */
	private static function sanitize_css_value( $value ) {
		if ( ! is_string( $value ) && ! ( is_numeric( $value ) && ! is_bool( $value ) ) ) {
			return '';
		}

		$value = wp_strip_all_tags( (string) $value );
		$value = str_replace( array( '<', '>', '{', '}', ';', '\\', '"', "'", '`' ), '', $value );

		if ( preg_match( '/expression\s*\(|javascript\s*:|@import/i', $value ) ) {
			return '';
		}

		return trim( $value );
	}

	/**
	 * Sanitize a spacing (padding / margin) value and convert a preset to a CSS variable.
	 *
	 * @param mixed $value Raw value, e.g. "20px" or "var:preset|spacing|40".
	 *
	 * @return string Safe value, or an empty string.
	 */
	private static function sanitize_spacing_value( $value ) {
		$value = self::sanitize_css_value( $value );

		// Replace preset value.
		if ( '' !== $value && false !== strpos( $value, 'var' ) ) {
			$value = str_replace( '|', '--', str_replace( 'var:', 'var(--wp--', $value ) ) . ')';
		}

		return $value;
	}

	/**
	 * Get font styles from props.
	 *
	 * @param string $pre    Prefix for the props.
	 * @param array  $props  All props or attributes.
	 * @param bool   $useImp Whether to add !important.
	 *
	 * @return string CSS font styles.
	 * @since 1.1.0
	 */
	public static function get_font_style( $pre, $props, $use_imp = false ) {
		$imp = $use_imp ? ' !important' : '';
		$map = array(
			'FontSize'      => 'font-size',
			'Decoration'    => 'text-decoration',
			'LetterSpacing' => 'letter-spacing',
			'LetterCase'    => 'text-transform',
			'LineHeight'    => 'line-height',
		);

		$styles = '';

		// Font family (a theme.json font stack, as the editor's convertInlineStyle() outputs it); strip anything that could end the declaration.
		if ( ! empty( $props[ $pre . 'Font' ] ) && is_string( $props[ $pre . 'Font' ] ) ) {
			$font_family = str_replace( array( '<', '>', '{', '}', ';', '\\' ), '', wp_strip_all_tags( $props[ $pre . 'Font' ] ) );
			if ( '' !== $font_family ) {
				$styles .= sprintf( 'font-family: %s%s;', $font_family, $imp );
			}
		}

		foreach ( $map as $key => $css_prop ) {
			if ( ! empty( $props[ $pre . $key ] ) ) {
				$value = self::sanitize_css_value( $props[ $pre . $key ] );
				if ( '' !== $value ) {
					$styles .= sprintf( '%s: %s%s;', $css_prop, $value, $imp );
				}
			}
		}

		$appearance = isset( $props[ $pre . 'FontAppearance' ] ) && is_array( $props[ $pre . 'FontAppearance' ] ) ? $props[ $pre . 'FontAppearance' ] : array();
		$appearance_map = array(
			'fontStyle'  => 'font-style',
			'fontWeight' => 'font-weight',
		);
		foreach ( $appearance_map as $key => $css_prop ) {
			if ( ! empty( $appearance[ $key ] ) ) {
				$value = self::sanitize_css_value( $appearance[ $key ] );
				if ( '' !== $value ) {
					$styles .= sprintf( '%s: %s%s;', $css_prop, $value, $imp );
				}
			}
		}

		return $styles;
	}

	/**
	 * Get border styles from props.
	 *
	 * @param string $pre    Prefix for the props.
	 * @param array  $props  All props or attributes.
	 * @param bool   $useImp Whether to add !important.
	 *
	 * @return string CSS border styles.
	 * @since 1.1.0
	 */
	public static function get_border_style( $pre, $props, $use_imp = false ) {
		$imp = $use_imp ? ' !important' : '';

		$styles = '';
		$border = array();

		// Border width.
		$border_key = $pre . 'border';
		if ( isset( $props[ $border_key ] ) && is_array( $props[ $border_key ] ) ) {
			$border = $props[ $border_key ];

			// Directional (top, right, etc.): width, style and color per side, with a solid style by default, as the editor's convertInlineStyle() outputs them.
			if ( isset( $border['top'] ) || isset( $border['right'] ) || isset( $border['bottom'] ) || isset( $border['left'] ) ) {
				foreach ( array( 'top', 'right', 'bottom', 'left' ) as $side ) {
					if ( ! isset( $border[ $side ] ) || ! is_array( $border[ $side ] ) ) {
						continue;
					}
					foreach ( array( 'width', 'style', 'color' ) as $prop ) {
						if ( isset( $border[ $side ][ $prop ] ) && '' !== $border[ $side ][ $prop ] ) {
							$value = self::sanitize_css_value( $border[ $side ][ $prop ] );
							if ( '' !== $value ) {
								$styles .= sprintf( 'border-%s-%s: %s%s;', $side, $prop, $value, $imp );
							}
						}
					}
					if ( ! isset( $border[ $side ]['style'] ) ) {
						$styles .= sprintf( 'border-%s-style: solid%s;', $side, $imp );
					}
				}
			} // Shorthand (single width)
			elseif ( isset( $border['width'] ) ) {
				$value = self::sanitize_css_value( $border['width'] );
				if ( '' !== $value ) {
					$styles .= sprintf( 'border-width: %s%s;', $value, $imp );
				}
			}
		}

		// Border color.
		if ( isset( $border['color'] ) ) {
			$value = self::sanitize_css_value( $border['color'] );
			if ( '' !== $value ) {
				$styles .= sprintf( 'border-color: %s%s;', $value, $imp );
			}
		}

		// Border Style
		if ( isset( $border['style'] ) ) {
			$value = self::sanitize_css_value( $border['style'] );
			if ( '' !== $value ) {
				$styles .= sprintf( 'border-style: %s%s;', $value, $imp );
			}
		}

		// Border radius.
		$radius_key = $pre . 'borderRadius';
		if ( isset( $props[ $radius_key ] ) ) {
			$radius = $props[ $radius_key ];

			// Full object
			if ( is_array( $radius ) ) {
				$map = array(
					'topLeft'     => 'border-top-left-radius',
					'topRight'    => 'border-top-right-radius',
					'bottomLeft'  => 'border-bottom-left-radius',
					'bottomRight' => 'border-bottom-right-radius',
				);
				foreach ( $map as $key => $css_prop ) {
					if ( ! empty( $radius[ $key ] ) ) {
						$value = self::sanitize_css_value( $radius[ $key ] );
						if ( '' !== $value ) {
							$styles .= sprintf( '%s: %s%s;', $css_prop, $value, $imp );
						}
					}
				}
			} // Shorthand
			elseif ( ( is_string( $radius ) && '' !== trim( $radius ) ) || is_numeric( $radius ) ) {
				$value = self::sanitize_css_value( $radius );
				if ( '' !== $value ) {
					$styles .= sprintf( 'border-radius: %s%s;', $value, $imp );
				}
			}
		}

		return $styles;
	}

	/**
	 * Get padding styles from props.
	 *
	 * @param string $pre    Prefix for the props.
	 * @param array  $props  All props or attributes.
	 * @param bool   $useImp Whether to add !important.
	 *
	 * @return string CSS padding styles.
	 * @since 1.1.0
	 */
	public static function get_padding_style( $pre, $props, $use_imp = false ) {
		return self::get_spacing_style( 'padding', $pre, $props, $use_imp );
	}

	/**
	 * Get margin styles from props.
	 *
	 * @since 1.6.0
	 *
	 * @param string $pre     Prefix for the props.
	 * @param array  $props   All props or attributes.
	 * @param bool   $useImp  Whether to add !important.
	 *
	 * @return string CSS margin styles.
	 */
	public static function get_margin_style( $pre, $props, $use_imp = false ) {
		return self::get_spacing_style( 'margin', $pre, $props, $use_imp );
	}

	/**
	 * Build padding / margin declarations from a { top, right, bottom, left } attribute.
	 *
	 * Only the four sides are accepted as keys, and every value is sanitized.
	 *
	 * @param string $type    "padding" or "margin".
	 * @param string $pre     Prefix for the props.
	 * @param array  $props   All props or attributes.
	 * @param bool   $use_imp Whether to add !important.
	 *
	 * @return string CSS declarations.
	 */
	private static function get_spacing_style( $type, $pre, $props, $use_imp = false ) {
		$imp = $use_imp ? ' !important' : '';

		if ( empty( $props[ $pre . $type ] ) || ! is_array( $props[ $pre . $type ] ) ) {
			return '';
		}

		$styles = '';

		foreach ( $props[ $pre . $type ] as $side => $value ) {
			if ( ! in_array( $side, array( 'top', 'right', 'bottom', 'left' ), true ) ) {
				continue;
			}

			$value = self::sanitize_spacing_value( $value );
			if ( '' === $value ) {
				continue;
			}

			$styles .= sprintf( '%1$s-%2$s: %3$s%4$s;', $type, $side, $value, $imp );
		}

		return $styles;
	}
}
