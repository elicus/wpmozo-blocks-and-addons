<?php
/**
 * The Template for displaying Layout 2
 * 
 * @author     Elicus Technologies <hello@elicus.com>
 * @link       https://www.elicus.com/
 * @copyright  2025 Elicus Technologies Private Limited
 * @version    1.1.0
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit; // Exit if accessed directly.
}

$testimonial_meta = '';
if ( ! empty( $author_name ) || ! empty( $author_designation ) || ! empty( $author_company )  ) {
	$testimonial_meta = sprintf(
		'<div class="wpmozo_testimonial_meta">
			<div class="wpmozo_testimonial_author_details">
				%1$s%2$s%3$s
			</div>
		</div>',
		! empty( $author_name ) ? $author_name : '',
		! empty( $author_designation ) ? $author_designation : '',
		! empty( $author_company ) ? $author_company : ''
	);
}

$testimonials .= sprintf(
	'<div id="wpmozo_single_testimonial_%1$s" class="%8$s">
		%2$s
		<div class="wpmozo_testimonial_desc">%3$s%4$s%5$s</div>
		%6$s
		%7$s
	</div>',
	esc_attr( $post_id ),
	isset( $author_image ) && '' !== $author_image ? $author_image : '',
	$opening_quote,
	apply_filters( 'the_content', do_shortcode( get_the_content( null, false, $post_id ) ) ),
	$closing_quote,
	! empty( $rating ) ? $rating : '',
	isset( $testimonial_meta ) ? $testimonial_meta : '',
	implode( ' ', get_post_class( 'wpmozo_single_testimonial_card', $post_id ) )
);