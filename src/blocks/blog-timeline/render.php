<?php
/**
 * Blog Timeline: front-end render.
 *
 * The saved block keeps its styles, wrapper and stem; only the posts are queried on each view,
 * so new posts appear without re-saving the page, and a timeline saved before its posts loaded
 * (or added from a pattern or by code) is not empty. The saved post items are replaced; the
 * item markup mirrors layouts/layout1.js, layouts/layout2.js and layouts/parts/*.
 *
 * @package wpmozo-blocks-and-addons
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit; // Exit if accessed directly.
}

if ( ! function_exists( 'wpmozo_bna_blog_timeline_query_ids' ) ) {
	/**
	 * Post IDs to show, in order, using the editor's rules: sticky posts first unless they are
	 * ignored, then the newest posts, up to the number of posts.
	 *
	 * @param array $attributes Block attributes.
	 * @return int[]
	 */
	function wpmozo_bna_blog_timeline_query_ids( $attributes ) {
		$posts_number = max( 1, absint( $attributes['postsNumber'] ?? 5 ) );
		$offset       = absint( $attributes['offsetNumber'] ?? 0 );
		$order        = 'asc' === strtolower( (string) ( $attributes['postOrder'] ?? 'desc' ) ) ? 'ASC' : 'DESC';
		$orderby_map  = array(
			'date'      => 'date',
			'modified'  => 'modified',
			'title'     => 'title',
			'slug'      => 'name',
			'id'        => 'ID',
			'rand'      => 'rand',
			'none'      => 'none',
			'relevance' => 'date', // Relevance needs a search term; fall back to date.
		);
		$orderby      = $orderby_map[ (string) ( $attributes['postOrderBy'] ?? 'date' ) ] ?? 'date';
		$categories   = array_values( array_filter( array_map( 'absint', (array) ( $attributes['includesCategories'] ?? array() ) ) ) );
		$ignore       = ! empty( $attributes['ignoreStickyPosts'] );

		$base = array(
			'post_type'           => 'post',
			'post_status'         => 'publish',
			'orderby'             => $orderby,
			'order'               => $order,
			'ignore_sticky_posts' => true,
			'no_found_rows'       => true,
			'fields'              => 'ids',
		);
		if ( ! empty( $categories ) ) {
			$base['category__in'] = $categories;
		}

		$sticky_ids = array();
		$sticky     = get_option( 'sticky_posts' );
		$sticky     = is_array( $sticky ) ? array_filter( array_map( 'absint', $sticky ) ) : array();

		if ( ! $ignore && ! empty( $sticky ) ) {
			$sticky_ids = get_posts(
				array_merge(
					$base,
					array(
						'post__in'       => $sticky,
						'posts_per_page' => 100,
						'offset'         => $offset,
					)
				)
			);
		}

		$remaining = $posts_number - count( $sticky_ids );
		$post_ids  = array();
		if ( $remaining > 0 ) {
			$args = array_merge(
				$base,
				array(
					'posts_per_page' => $remaining,
					'offset'         => $offset,
				)
			);
			if ( ! $ignore && ! empty( $sticky ) ) {
				$args['post__not_in'] = $sticky;
			}
			$post_ids = get_posts( $args );
		}

		return array_slice( array_values( array_unique( array_merge( $sticky_ids, $post_ids ) ) ), 0, $posts_number );
	}
}

if ( ! function_exists( 'wpmozo_bna_blog_timeline_item' ) ) {
	/**
	 * One timeline post (the current post in the loop).
	 *
	 * @param array $attributes Block attributes.
	 * @return string
	 */
	function wpmozo_bna_blog_timeline_item( $attributes ) {
		$post_id = get_the_ID();
		$link    = get_permalink();
		$layout  = 'layout2' === ( $attributes['layout'] ?? 'layout1' ) ? 'layout2' : 'layout1';
		$level   = strtolower( (string) ( $attributes['titleLevel'] ?? 'h3' ) );
		$level   = in_array( $level, array( 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'div', 'span' ), true ) ? $level : 'h3';

		// Stem icon.
		$stem_icon = '';
		if ( ! empty( $attributes['timelineIcon'] ) ) {
			$stem_icon = sprintf(
				'<div class="wpmozo_bna_blog_timeline_stem_center"><span class="wpmozo_bna_blog_timeline_post_icon %s"></span></div>',
				esc_attr( $attributes['timelineIcon'] )
			);
		}

		// Date.
		$date = '';
		if ( ! empty( $attributes['showDate'] ) ) {
			$format = ! empty( $attributes['dateFormat'] ) ? $attributes['dateFormat'] : 'M j, Y';
			$date   = esc_html( get_the_date( $format ) );
		}

		// Thumbnail.
		$thumbnail = '';
		if ( ! empty( $attributes['showThumbnail'] ) && has_post_thumbnail() ) {
			$thumb_id = get_post_thumbnail_id();
			$size     = ! empty( $attributes['featuredImageSize'] ) ? $attributes['featuredImageSize'] : 'large';
			$image    = wp_get_attachment_image_src( $thumb_id, $size );
			if ( $image ) {
				$thumbnail = sprintf(
					'<div class="wpmozo_bna_blog_timeline_image_wrapper"><a href="%1$s" class="wpmozo_bna_blog_timeline_image_link"><img src="%2$s" alt="%3$s"/></a></div>',
					esc_url( $link ),
					esc_url( $image[0] ),
					esc_attr( (string) get_post_meta( $thumb_id, '_wp_attachment_image_alt', true ) )
				);
			}
		}

		// Title, without the "Protected: " prefix of password-protected posts (the editor and the
		// saved markup never showed it).
		$plain_title = static function () {
			return '%s';
		};
		add_filter( 'protected_title_format', $plain_title );
		$title = get_the_title();
		remove_filter( 'protected_title_format', $plain_title );
		$title_html = '';
		if ( '' !== $title ) {
			$title_html = sprintf(
				'<%1$s class="wpmozo_bna_blog_timeline_post_title"><a href="%2$s">%3$s</a></%1$s>',
				$level,
				esc_url( $link ),
				esc_html( $title )
			);
		}

		// Meta: categories, author, comments.
		$meta            = '';
		$show_categories = ! empty( $attributes['showCategories'] );
		$show_author     = ! empty( $attributes['showAuthor'] );
		$show_comments   = ! empty( $attributes['showComments'] );
		if ( $show_categories || $show_author || $show_comments ) {
			$parts = '';
			if ( $show_categories ) {
				$cats = array();
				foreach ( get_the_category() as $cat ) {
					$cats[] = sprintf( '<a href="%1$s">%2$s</a>', esc_url( get_category_link( $cat ) ), esc_html( $cat->name ) );
				}
				if ( $cats ) {
					$parts .= '<span class="wpmozo_bna_blog_timeline_meta_icon"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 448 512" width="1em" height="1em" fill="currentColor"><rect x="32" y="32" width="96" height="96" rx="24"></rect><rect x="176" y="32" width="96" height="96" rx="24"></rect><rect x="320" y="32" width="96" height="96" rx="24"></rect><rect x="32" y="176" width="96" height="96" rx="24"></rect><rect x="176" y="176" width="96" height="96" rx="24"></rect><rect x="320" y="176" width="96" height="96" rx="24"></rect><rect x="32" y="320" width="96" height="96" rx="24"></rect><rect x="176" y="320" width="96" height="96" rx="24"></rect><rect x="320" y="320" width="96" height="96" rx="24"></rect></svg></span>';
					$parts .= '<span class="wpmozo_bna_blog_timeline_post_categories">' . implode( ', ', $cats ) . '</span>';
				}
			}
			if ( $show_author ) {
				$author_id   = (int) get_post_field( 'post_author' );
				$author_name = $author_id ? get_the_author_meta( 'display_name', $author_id ) : '';
				if ( '' !== $author_name ) {
					$parts .= '<span class="wpmozo_bna_blog_timeline_meta_icon"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 448 512" width="1em" height="1em" fill="currentColor"><path d="M224 256c70.7 0 128-57.3 128-128S294.7 0 224 0 96 57.3 96 128s57.3 128 128 128zm89.6 32h-11.8c-22.2 10.3-46.9 16-73.8 16s-51.6-5.7-73.8-16h-11.8C62.1 288 0 350.1 0 426.7V464c0 26.5 21.5 48 48 48h352c26.5 0 48-21.5 48-48v-37.3c0-76.6-62.1-138.7-134.4-138.7z"></path></svg></span>';
					$parts .= sprintf( '<span class="author"><a href="%1$s">%2$s</a></span>', esc_url( get_author_posts_url( $author_id ) ), esc_html( $author_name ) );
				}
			}
			if ( $show_comments ) {
				$count  = (int) get_comments_number();
				/* translators: %s: number of comments. */
				$label  = sprintf( _n( '%s Comment', '%s Comments', $count, 'wpmozo-blocks-and-addons' ), $count );
				$parts .= '<span class="wpmozo_bna_blog_timeline_meta_icon"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="1em" height="1em" fill="currentColor"><path d="M256 32C114.6 32 0 125.1 0 240c0 49.6 24.3 95 64.9 130.1C59 421.3 27.4 454.1 27 454.5a24 24 0 0 0 17.3 40.9c63.5 0 114.4-19.4 150.5-39.7 19.4 3.3 39.6 5.3 61.2 5.3 141.4 0 256-93.1 256-208S397.4 32 256 32z"></path></svg></span>';
				$parts .= '<span class="comments">' . esc_html( $label ) . '</span>';
			}
			$meta = '<p class="wpmozo_bna_blog_timeline_meta">' . $parts . '</p>';
		}

		// Excerpt: the first N words of the excerpt text, as in the editor.
		$excerpt = '';
		$length  = absint( $attributes['excerptLength'] ?? 50 );
		if ( ! empty( $attributes['showExcerpt'] ) && $length && ! post_password_required() ) {
			$text = html_entity_decode( wp_strip_all_tags( apply_filters( 'the_excerpt', get_the_excerpt() ) ), ENT_QUOTES, get_bloginfo( 'charset' ) );
			if ( '' !== trim( $text ) ) {
				$words   = explode( ' ', $text );
				$trimmed = trim( implode( ' ', array_slice( $words, 0, $length ) ) );
				if ( count( $words ) > $length ) {
					$trimmed .= '...';
				}
				$excerpt = '<div class="wpmozo_bna_blog_timeline_post_content_inner">' . esc_html( $trimmed ) . '</div>';
			}
		}

		// Read more button.
		$button = '';
		if ( ! empty( $attributes['showReadMore'] ) ) {
			$use_icon = ! empty( $attributes['buttonUseIcon'] );
			$classes  = array(
				'wpmozo-bna-button',
				( $use_icon && ! empty( $attributes['buttonIconOnHover'] ) ) ? 'wpmozo-icon-on-hover' : '',
				( $use_icon && 'before' === ( $attributes['buttonIconPosition'] ?? 'after' ) ) ? 'wpmozo-icon-at-before' : 'wpmozo-icon-at-after',
			);
			$icon     = ( $use_icon && ! empty( $attributes['buttonIcon'] ) ) ? sprintf( '<i class="wpmozo-bna-icon %s"></i>', esc_attr( $attributes['buttonIcon'] ) ) : '';
			$button   = sprintf(
				'<div class="wpmozo-bna-button-wrap wpmozo_bna_blog_timeline_read_more_link"><a href="%1$s" class="%2$s"><span class="wpmozo-bna-btn-text">%3$s</span>%4$s</a></div>',
				esc_url( $link ),
				esc_attr( implode( ' ', $classes ) ),
				esc_html( $attributes['readMoreText'] ?? '' ),
				$icon
			);
		}

		$post_class = esc_attr( implode( ' ', get_post_class() ) );
		$date_div   = '' !== $date ? '<div class="wpmozo_bna_blog_timeline_meta_date"><span class="published">' . $date . '</span></div>' : '';

		if ( 'layout2' === $layout ) {
			$mobile_date = '' !== $date ? '<div class="wpmozo_bna_blog_timeline_meta_date wpmozo_bna_mobile_date"><span class="published">' . $date . '</span></div>' : '';
			return sprintf(
				'<article id="post-%1$d" class="wpmozo_bna_blog_timeline_post %2$s">%3$s<div class="wpmozo_bna_blog_timeline_post_content">%4$s<div class="wpmozo_bna_blog_timeline_content_wrapper">%5$s<span class="wpmozo_bna_blog_timeline_triangle"></span></div></div><div class="wpmozo_bna_blog_timeline_outer_container">%6$s</div></article>',
				$post_id,
				$post_class,
				$stem_icon,
				$mobile_date,
				$thumbnail . $title_html . $meta . $excerpt . $button,
				$date_div
			);
		}

		return sprintf(
			'<article id="post-%1$d" class="wpmozo_bna_blog_timeline_post %2$s">%3$s<div class="wpmozo_bna_blog_timeline_post_content"><div class="wpmozo_bna_blog_timeline_content_wrapper">%4$s</div></div><div class="wpmozo_bna_blog_timeline_outer_container"></div></article>',
			$post_id,
			$post_class,
			$stem_icon,
			$date_div . $thumbnail . $title_html . $meta . $excerpt . $button
		);
	}
}

if ( ! function_exists( 'wpmozo_bna_blog_timeline_render' ) ) {
	/**
	 * Saved block markup with the post items replaced by the current posts.
	 *
	 * @param array  $attributes Block attributes.
	 * @param string $content    Saved block markup.
	 * @return string
	 */
	function wpmozo_bna_blog_timeline_render( $attributes, $content ) {
		$wrapper = strpos( $content, 'class="wpmozo_bna_blog_timeline_wrapper' );
		$open    = false !== $wrapper ? strpos( $content, '>', $wrapper ) : false;
		$stem    = false !== $open ? strpos( $content, '<div class="wpmozo_bna_stem_wrapper', $open ) : false;

		// Not the expected saved markup: leave it as it is.
		if ( false === $stem ) {
			return $content;
		}

		$items = '';
		$ids   = wpmozo_bna_blog_timeline_query_ids( $attributes );
		if ( ! empty( $ids ) ) {
			$query = new WP_Query(
				array(
					'post_type'           => 'post',
					'post_status'         => 'publish',
					'post__in'            => $ids,
					'orderby'             => 'post__in',
					'posts_per_page'      => count( $ids ),
					'ignore_sticky_posts' => true,
					'no_found_rows'       => true,
				)
			);
			while ( $query->have_posts() ) {
				$query->the_post();
				$items .= wpmozo_bna_blog_timeline_item( $attributes );
			}
			wp_reset_postdata();
		}

		return substr( $content, 0, $open + 1 ) . $items . substr( $content, $stem );
	}
}

echo wpmozo_bna_blog_timeline_render( $attributes, $content ); // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped -- saved block markup plus items escaped above.
