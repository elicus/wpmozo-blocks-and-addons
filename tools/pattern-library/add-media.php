<?php
/**
 * Add a content image to a source's media map (Pattern Library authoring tool, CLI only, not shipped).
 *
 * Usage:
 *   php tools/pattern-library/add-media.php --source=lite|pro --library=<CDN .../patterns/lite or pro>
 *       --key=<key> --file=<image.webp|png|jpg> --alt="Description of the image"
 *
 * Copies the image to media/<key>.<revision>.<ext> and writes its data/media.json entry: file, sha256,
 * bytes, width, height and alt (the checksum identifies the image when a site copies it into its Media
 * Library). A new key starts at revision 1. A key that already exists gets the next revision and its entry
 * points at the new file; the old file stays, because pages already inserted use it.
 *
 * Use WebP where you can (the authoring rule); PNG and JPEG are accepted. For an SVG illustration run
 * render-art.cjs first.
 *
 * @package WPMozo_Blocks_And_Addons
 */

// phpcs:disable WordPress.WP.AlternativeFunctions, WordPress.Security.EscapeOutput -- A CLI tool that runs outside WordPress.

if ( 'cli' !== PHP_SAPI ) {
	exit( 1 );
}

require __DIR__ . '/lib/library-files.php';

$opts = getopt( '', array( 'source:', 'library:', 'key:', 'file:', 'alt:' ) );
foreach ( array( 'source', 'library', 'key', 'file', 'alt' ) as $required ) {
	if ( ! isset( $opts[ $required ] ) || '' === trim( $opts[ $required ] ) ) {
		fwrite( STDERR, "Missing --$required\n" );
		exit( 2 );
	}
}
$library = rtrim( $opts['library'], '/' ) . '/';
$key     = $opts['key'];
if ( ! preg_match( '/^[a-z0-9]+(-[a-z0-9]+)*$/', $key ) || strlen( $key ) > 64 || ! is_dir( $library ) || ! is_file( $opts['file'] ) ) {
	fwrite( STDERR, "Invalid --key (lowercase letters, digits, single hyphens), --library or --file\n" );
	exit( 2 );
}
$size = getimagesize( $opts['file'] );
$ext  = array(
	'image/webp' => 'webp',
	'image/png'  => 'png',
	'image/jpeg' => 'jpg',
);
if ( false === $size || ! isset( $ext[ $size['mime'] ] ) ) {
	fwrite( STDERR, "The file must be a WebP, PNG or JPEG image\n" );
	exit( 1 );
}
$bytes = filesize( $opts['file'] );
if ( $bytes > 5242880 ) {
	fwrite( STDERR, "The image is larger than 5 MB, the most a site copies\n" );
	exit( 1 );
}

$map_file = $library . 'data/media.json';
$map      = is_file( $map_file ) ? wpmozo_pl_read_json( $map_file, $error ) : array();
if ( null === $map ) {
	fwrite( STDERR, "$map_file: $error\n" );
	exit( 1 );
}

$revision = 1;
if ( isset( $map[ $key ]['file'] ) && preg_match( '#\.(\d+)\.[a-z]+$#', $map[ $key ]['file'], $m ) ) {
	$revision = (int) $m[1] + 1;
}
$relative = 'media/' . $key . '.' . $revision . '.' . $ext[ $size['mime'] ];
$hash     = hash_file( 'sha256', $opts['file'] );

// The same file again under the same key is not a new revision.
if ( isset( $map[ $key ]['sha256'] ) && $map[ $key ]['sha256'] === $hash ) {
	echo json_encode( array( 'key' => $key, 'note' => 'unchanged: this image is already the current one', 'file' => $map[ $key ]['file'] ), JSON_UNESCAPED_SLASHES ) . "\n";
	exit( 0 );
}
if ( file_exists( $library . $relative ) ) {
	fwrite( STDERR, "$relative already exists\n" );
	exit( 1 );
}
if ( ! is_dir( $library . 'media' ) && ! mkdir( $library . 'media', 0755, true ) ) {
	fwrite( STDERR, "Cannot create the media folder\n" );
	exit( 1 );
}
copy( $opts['file'], $library . $relative );

$map[ $key ] = array(
	'file'   => $relative,
	'sha256' => $hash,
	'bytes'  => $bytes,
	'width'  => $size[0],
	'height' => $size[1],
	'alt'    => trim( $opts['alt'] ),
);
if ( ! is_dir( dirname( $map_file ) ) ) {
	mkdir( dirname( $map_file ), 0755, true );
}
file_put_contents( $map_file, wpmozo_pl_json( $map ) );

echo json_encode(
	array(
		'key'     => $key,
		'file'    => $relative,
		'sha256'  => $hash,
		'bytes'   => $bytes,
		'width'   => $size[0],
		'height'  => $size[1],
		'warning' => 'image/webp' === $size['mime'] ? null : 'not WebP: WebP is the authoring rule',
		'use'     => 'In the design, insert the image by its URL: <cdn url>/' . $relative,
	),
	JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT
) . "\n";
