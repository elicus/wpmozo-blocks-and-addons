<?php
/**
 * Pattern Library images in the Media Library.
 *
 * When a user inserts a pattern, each content image is copied once from the CDN into the site's
 * Media Library, and the inserted blocks use that copy. Images are identified by the SHA-256 listed
 * in the source's media map (data/media.json), so inserting the same pattern again, on the same page
 * or another, or another pattern that uses the same file, reuses the attachment: nothing is downloaded
 * or added twice. Browsing and the live preview never come here: they keep using CDN URLs.
 *
 * Any problem (not allowed to upload, the CDN can't be reached, a file that doesn't match its hash)
 * returns null and the caller keeps the CDN URL, so inserting still works. On a local development host
 * the image is used by URL and not copied.
 *
 * @package WPMozo_Blocks_And_Addons
 */

defined( 'ABSPATH' ) || exit;

/**
 * Copies pattern images into the Media Library.
 */
final class Mozo_Bna_Library_Media {

	/**
	 * Attachment meta: SHA-256 of the file (the identity of a library image).
	 *
	 * @var string
	 */
	const META_HASH = '_wpmozo_library_media';

	/**
	 * Attachment meta: "<source>/<key>" of the media map entry it was copied for (information only).
	 *
	 * @var string
	 */
	const META_KEY = '_wpmozo_library_media_key';

	/**
	 * Largest image copied, in bytes.
	 *
	 * @var int
	 */
	const MAX_BYTES = 5242880;

	/**
	 * Image types accepted.
	 *
	 * @var array
	 */
	const MIMES = array(
		'webp'     => 'image/webp',
		'png'      => 'image/png',
		'jpg|jpeg' => 'image/jpeg',
	);

	/**
	 * Resolver (media maps and URLs).
	 *
	 * @var Mozo_Bna_Library_Resolver
	 */
	private $resolver;

	/**
	 * Constructor.
	 *
	 * @param Mozo_Bna_Library_Resolver $resolver Resolver.
	 */
	public function __construct( $resolver ) {
		$this->resolver = $resolver;
	}

	/**
	 * Whether a URL points at a local development host, whose images are used by URL, not copied.
	 *
	 * @param string $url URL.
	 * @return bool
	 */
	public static function is_local_url( $url ) {
		$host = strtolower( (string) wp_parse_url( $url, PHP_URL_HOST ) );
		$local = in_array( $host, array( 'localhost', '127.0.0.1', '::1', '[::1]' ), true ) || '.localhost' === substr( $host, -10 );
		/**
		 * Filters whether a pattern image is used by URL instead of being copied into the Media Library.
		 *
		 * @since n.e.x.t
		 * @param bool   $skip True for a local development host (localhost, 127.0.0.1, ::1, *.localhost).
		 * @param string $url  The image's CDN URL.
		 */
		return (bool) apply_filters( 'wpmozo_bna_library_media_skip_download', $local, $url );
	}

	/**
	 * The Media Library copy of a pattern image, copied first when this site has none.
	 *
	 * @param string $source Source id.
	 * @param string $key    Media map key.
	 * @return array|null { id: int, url: string }, or null to keep the CDN URL.
	 */
	public function ensure( $source, $key ) {
		$map   = $this->resolver->get_map( $source, 'media' );
		$entry = isset( $map[ $key ] ) && is_array( $map[ $key ] ) ? $map[ $key ] : null;
		if ( null === $entry || empty( $entry['file'] ) || empty( $entry['sha256'] ) || ! is_string( $entry['sha256'] ) || ! preg_match( '/^[a-f0-9]{64}$/', $entry['sha256'] ) ) {
			return null;
		}
		$url = $this->resolver->asset_url( $source, $entry['file'] );
		if ( '' === $url || self::is_local_url( $url ) || ! current_user_can( 'upload_files' ) ) {
			return null;
		}

		$existing = $this->find( $entry['sha256'] );
		if ( null !== $existing ) {
			return $existing;
		}

		// One copy at a time per image, so two inserts at once can't add it twice.
		$lock = 'wpmozo_lib_media_lock_' . substr( $entry['sha256'], 0, 32 );
		if ( ! add_option( $lock, time(), '', false ) ) {
			if ( (int) get_option( $lock ) < time() - 60 ) {
				delete_option( $lock ); // A lock left behind by a request that died.
			}
			for ( $wait = 0; $wait < 40; $wait++ ) {
				usleep( 250000 );
				$existing = $this->find( $entry['sha256'] );
				if ( null !== $existing ) {
					return $existing;
				}
				if ( false === get_option( $lock ) ) {
					break;
				}
			}
			if ( ! add_option( $lock, time(), '', false ) ) {
				return null;
			}
		}

		try {
			$created = $this->copy( $source, $key, $entry, $url );
		} finally {
			delete_option( $lock );
		}
		return $created;
	}

	/**
	 * An attachment already made for this hash, if its file is still there.
	 *
	 * @param string $sha256 SHA-256.
	 * @return array|null { id: int, url: string }
	 */
	private function find( $sha256 ) {
		$ids = get_posts(
			array(
				'post_type'              => 'attachment',
				'post_status'            => 'inherit',
				'posts_per_page'         => 5,
				'fields'                 => 'ids',
				'no_found_rows'          => true,
				'update_post_term_cache' => false,
				'meta_key'               => self::META_HASH, // phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_meta_key -- One indexed lookup of our own meta, only when a user inserts a pattern.
				'meta_value'             => $sha256, // phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_meta_value
			)
		);
		foreach ( $ids as $id ) {
			$file = get_attached_file( $id );
			$url  = wp_get_attachment_url( $id );
			if ( $file && is_file( $file ) && $url ) {
				return array(
					'id'  => (int) $id,
					'url' => $url,
				);
			}
		}
		return null;
	}

	/**
	 * Download, check and store one image.
	 *
	 * @param string $source Source id.
	 * @param string $key    Media map key.
	 * @param array  $entry  Media map entry.
	 * @param string $url    The image's CDN URL (built from the registered source, never from the browser).
	 * @return array|null { id: int, url: string }
	 */
	private function copy( $source, $key, $entry, $url ) {
		require_once ABSPATH . 'wp-admin/includes/file.php';
		require_once ABSPATH . 'wp-admin/includes/media.php';
		require_once ABSPATH . 'wp-admin/includes/image.php';

		$tmp = download_url( $url, 20 );
		if ( is_wp_error( $tmp ) ) {
			return null;
		}
		$bytes = filesize( $tmp );
		$size  = wp_getimagesize( $tmp );
		if ( false === $bytes || $bytes > self::MAX_BYTES || ! hash_equals( $entry['sha256'], hash_file( 'sha256', $tmp ) ) || ! is_array( $size ) || ! in_array( $size['mime'], self::MIMES, true ) ) {
			wp_delete_file( $tmp );
			return null;
		}

		// wp_handle_sideload() takes the file by reference.
		$upload = array(
			'name'     => basename( $entry['file'] ),
			'tmp_name' => $tmp,
		);
		$moved  = wp_handle_sideload(
			$upload,
			array(
				'test_form' => false,
				'mimes'     => self::MIMES,
			)
		);
		if ( ! empty( $moved['error'] ) || empty( $moved['file'] ) ) {
			wp_delete_file( $tmp );
			return null;
		}

		$alt = isset( $entry['alt'] ) && is_string( $entry['alt'] ) ? $entry['alt'] : '';
		$id  = wp_insert_attachment(
			array(
				'post_mime_type' => $moved['type'],
				'post_title'     => sanitize_text_field( '' !== $alt ? $alt : $key ),
				'post_content'   => '',
				'post_status'    => 'inherit',
			),
			$moved['file'],
			0,
			true
		);
		if ( is_wp_error( $id ) ) {
			wp_delete_file( $moved['file'] );
			return null;
		}
		wp_update_attachment_metadata( $id, wp_generate_attachment_metadata( $id, $moved['file'] ) );
		update_post_meta( $id, '_wp_attachment_image_alt', sanitize_text_field( $alt ) );
		update_post_meta( $id, self::META_HASH, $entry['sha256'] );
		update_post_meta( $id, self::META_KEY, $source . '/' . $key );

		return array(
			'id'  => (int) $id,
			'url' => (string) wp_get_attachment_url( $id ),
		);
	}
}
