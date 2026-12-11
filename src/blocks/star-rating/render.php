<?php
/**
 * Star Rating: adds the rating icon SVGs to the saved block markup.
 *
 * The saved content keeps one empty placeholder per icon, for example
 * <span data-wpmozo-icon="heart-filled"></span>, and each placeholder is
 * filled here from the plugin's rate-icons folder, so the SVG markup is not
 * stored in every block. Content saved before this keeps its inline SVGs and
 * has no placeholders, so it is returned unchanged.
 *
 * @see https://github.com/WordPress/gutenberg/blob/trunk/docs/reference-guides/block-api/block-metadata.md#render
 *
 * @var string $content Saved block markup.
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit; // Exit if accessed directly.
}

if ( ! function_exists( 'wpmozo_bna_star_rating_icon_svg' ) ) {
	/**
	 * SVG markup of one rating icon, read once per request.
	 *
	 * @param string $icon Icon file name without .svg, e.g. heart-filled or smiley_scale/3_empty.
	 * @return string SVG markup, or '' for an unknown icon.
	 */
	function wpmozo_bna_star_rating_icon_svg( $icon ) {
		static $icons = array();

		if ( ! isset( $icons[ $icon ] ) ) {
			$icons[ $icon ] = '';
			$file           = WPMOZO_BNA_ASSETS_DIR_PATH . 'rate-icons/' . $icon . '.svg';
			// Only the plugin's own filled and empty icon files.
			if ( preg_match( '#^(?:(?:like|heart|smiley|trophy|sun|drop)-|smiley_scale/[1-5]_)(?:filled|empty)$#', $icon ) && is_readable( $file ) ) {
				$svg = (string) file_get_contents( $file ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents
				// Drop the XML declaration and editor comments, as the block editor does.
				$icons[ $icon ] = trim( preg_replace( '/<\?xml.*?\?>|<!--.*?-->/s', '', $svg ) );
			}
		}

		return $icons[ $icon ];
	}
}

// phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- Saved block markup plus the plugin's own SVG files.
echo preg_replace_callback(
	'#(<span\b[^>]*\sdata-wpmozo-icon="([a-z_]+(?:-|/[1-5]_)(?:filled|empty))"[^>]*>)(</span>)#',
	static function ( $placeholder ) {
		return $placeholder[1] . wpmozo_bna_star_rating_icon_svg( $placeholder[2] ) . $placeholder[3];
	},
	$content
);
