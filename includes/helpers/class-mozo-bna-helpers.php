<?php
namespace WPMOZO\BNA\Helpers;

/**
 * Handles the helper functions.
 *
 * @link       https://elicus.com
 * @since      1.5.0
 *
 * @package    WPMozo_Blocks_And_Addons
 * @subpackage WPMozo_Blocks_And_Addons/includes
 */

// If this file is called directly, abort.
if ( ! defined( 'WPINC' ) ) {
	die;
}

class Mozo_Bna_Helpers{

	/**
	 * Returns the value unchanged. This is not an escaping function.
	 *
	 * Nothing in this plugin calls it any more: its output is escaped where it
	 * is printed. It is kept only because WPMozo Blocks and Addons Pro 1.1.0
	 * and older call it, and removing it would be a fatal error on sites that
	 * update this plugin before Pro. Remove it once Pro no longer uses it.
	 *
	 * @since 1.5.0
	 * @deprecated 1.9.4 Escape at output instead.
	 *
	 * @param mixed $passthru Value to return.
	 * @return mixed
	 */
	public static function esc_previously( $passthru ) {
		return $passthru;
	}

	/**
	 * Return a heading tag name from a block attribute, limited to h1-h6.
	 *
	 * Block attributes are saved by the user, so they must never be printed
	 * as a tag name without checking them against a fixed list.
	 *
	 * @since 1.9.4
	 *
	 * @param mixed  $tag     Tag from the block attribute.
	 * @param string $default Tag to use when $tag is not allowed.
	 * @return string One of h1, h2, h3, h4, h5, h6.
	 */
	public static function sanitize_heading_tag( $tag, $default = 'h2' ) {
		$allowed = array( 'h1', 'h2', 'h3', 'h4', 'h5', 'h6' );
		$tag     = is_string( $tag ) ? strtolower( trim( $tag ) ) : '';

		if ( in_array( $tag, $allowed, true ) ) {
			return $tag;
		}

		return in_array( $default, $allowed, true ) ? $default : 'h2';
	}

	/**
	 * Return a layout name from a block attribute, limited to the given list.
	 *
	 * @since 1.9.4
	 *
	 * @param mixed  $layout  Layout from the block attribute.
	 * @param array  $allowed Allowed layout names.
	 * @param string $default Layout to use when $layout is not allowed.
	 * @return string
	 */
	public static function sanitize_layout( $layout, $allowed = array( 'layout1', 'layout2' ), $default = 'layout1' ) {
		return ( is_string( $layout ) && in_array( $layout, $allowed, true ) ) ? $layout : $default;
	}

	/**
	 * Count words, characters (excluding spaces),
	 * or characters (including spaces).
	 *
	 * @param string $text       Text to count.
	 * @param string $count_type Count type: 'words', 'characters_excluding_spaces', or 'characters_including_spaces'.
	 *
	 * @return int Count of specified type.
	 */
	public static function count_text( $text, $count_type ) {
		switch ( $count_type ) {
			case 'characters_excluding_spaces':
				return strlen( preg_replace( '/\s+/', '', $text ) );
			case 'characters_including_spaces':
				return strlen( $text );
			case 'words':
			default:
				return str_word_count( wp_strip_all_tags( $text ) );
		}
	}

	/**
	 * Trim characters to a specified length.
	 *
	 * @param string $text Text to trim.
	 * @param int    $max_length Maximum length of the text.
	 * @param string $count_type Locale-specific word count type. Possible values are `characters_excluding_spaces`,
	 *           `characters_including_spaces`, or `words`. Defaults to `words`.
	 *
	 * @return string Trimmed text.
	 */
	public static function trim_characters( $text, $max_length, $count_type ) {
		$pure_text = wp_strip_all_tags( $text );
		$trimmed   = mb_substr( $pure_text, 0, $max_length );

		if ( 'characters_including_spaces' === $count_type ) {
			return $trimmed;
		}

		preg_match_all( '/([\s]+)/', $trimmed, $spaces );
		$space_count = ! empty( $spaces[0] ) ? count( $spaces[0] ) : 0;

		return mb_substr( $pure_text, 0, $max_length + $space_count );
	}

	/**
	 * Truncate the content.
	 *
	 * @param string $content content/post content that needs to truncate.
	 * @param integer $length lendth of words needs to limit.
	 * @param string $endwith string that end with.
	 * @param string $count_type Locale-specific word count type. Possible values are `characters_excluding_spaces`,
	 *           `characters_including_spaces`, or `words`. Defaults to `words`.
	 *
	 * @return string truncate content.
	 */
	public static function truncate_content( $content, $length = 100, $endwith = '', $count_type = '' ) {
		$count_type = ! empty( $count_type ) ? $count_type : wp_get_word_count_type();
		$word_count = self::count_text( $content, $count_type );

		if ( $word_count <= $length ) {
			return $content;
		}

		// Trims by words.
		if ( 'words' === $count_type ) {
			return wpautop( wp_trim_words( $content, $length ) );
		}

		return self::trim_characters( $content, $length, $count_type ) . esc_attr( $endwith );
	}

	/**
	 * Get social icon for team member.
	 *
	 * @since 1.6.0
	 *
	 * @param string $type  Social icons slug/name to manage class.
	 * @param string $url   Social profile URL.
	 * @param string $icon  Icon class for social icon.
	 * @param bool $target  Social link target to open in new window or in he same.
	 *
	 * @return string Link "a" tag for social icon.
	 */
	public static function get_team_member_social( $type, $url, $icon, $target ) {

		// If no url, return blank.
		if ( empty( $url ) ) {
			return '';
		}

		// Update email and phone urls.
		if ( 'email' === $type ) {
			$url = 'mailto:' . sanitize_email( $url );
		} elseif ( 'phone' === $type ) {
			$url = 'tel:' . sanitize_text_field( $url );
		} else {
			$url = esc_url( $url );
		}

		return sprintf(
			'<a href="%1$s" target="%2$s">
				<span class="wpmozo_bna_team_member_social_icon wpmozo_bna_team_%3$s %4$s"></span>
			</a>',
			esc_url( $url ),
			( 'same' === $target ) ? '_self' : '_blank',
			esc_attr( $type ),
			esc_attr( $icon )
		);
	}
}