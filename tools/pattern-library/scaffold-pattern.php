<?php
/**
 * Create a pattern's pattern.xml from its content file (Pattern Library authoring tool, CLI only, not shipped).
 *
 * Usage:
 *   php tools/pattern-library/scaffold-pattern.php --source=lite|pro --library=<CDN .../patterns/lite or pro>
 *       --slug=<slug> --title="…" --category=<id> [--description="…"] [--tags=light,dark]
 *       [--keywords=a,b] [--order=<n>] [--since=<x.y.z>] [--layout=full|wide|content]
 *       [--wordpress=">=7.1"] [--force]
 *   php tools/pattern-library/scaffold-pattern.php --source=… --library=… --slug=<slug> --bump
 *
 * Writes patterns/<slug>/pattern.xml next to the content file that build-content.php made, with everything
 * that can be derived filled in: the blocks the content uses, revision 1, access (free for lite, pro
 * otherwise), the thumbnail and preview names, a placeholder preview height (the gate writes the real one).
 * Defaults, printed when used: `since` and `wordpress` from the source's newest existing pattern, `order`
 * 10 above the highest in the source, tags "light". Refuses to overwrite an existing pattern.xml without --force.
 *
 * --refresh-blocks rewrites the <requires><blocks> list of an existing pattern.xml from its content file (after
 * build-content.php made new content for a changed pattern).
 *
 * --bump raises the revision of an existing pattern.xml by one and renames its thumbnail and preview files to
 * the new revision (the flow for changing a released pattern: bump, export, build-content, compile --bootstrap,
 * gate, compile). It changes nothing else.
 *
 * Run compile.php afterwards: it checks the result (category, tags, blocks) against the schema.
 *
 * @package WPMozo_Blocks_And_Addons
 */

// phpcs:disable WordPress.WP.AlternativeFunctions, WordPress.Security.EscapeOutput -- A CLI tool that runs outside WordPress.

if ( 'cli' !== PHP_SAPI ) {
	exit( 1 );
}

require __DIR__ . '/lib/library-files.php';

$opts = getopt( '', array( 'source:', 'library:', 'slug:', 'title:', 'category:', 'description:', 'tags:', 'keywords:', 'order:', 'since:', 'layout:', 'wordpress:', 'force', 'bump', 'refresh-blocks' ) );
foreach ( array( 'source', 'library', 'slug' ) as $required ) {
	if ( empty( $opts[ $required ] ) ) {
		fwrite( STDERR, "Missing --$required\n" );
		exit( 2 );
	}
}
$id_pattern = '/^[a-z0-9]+(-[a-z0-9]+)*$/';
$source     = $opts['source'];
$slug       = $opts['slug'];
$library    = rtrim( $opts['library'], '/' ) . '/';
if ( ! preg_match( $id_pattern, $source ) || ! preg_match( $id_pattern, $slug ) || strlen( $slug ) > 64 || ! is_dir( $library ) ) {
	fwrite( STDERR, "Invalid --source, --slug or --library\n" );
	exit( 2 );
}
$folder = $library . 'patterns/' . $slug . '/';
$xml    = $folder . 'pattern.xml';

/**
 * Newest value of an element among a source's existing pattern.xml files.
 *
 * @param string $library Source folder with trailing slash.
 * @param string $element Element name.
 * @param string $skip    Slug to leave out.
 * @return array Values, in folder order.
 */
function wpmozo_scaffold_values( $library, $element, $skip ) {
	$values = array();
	foreach ( glob( $library . 'patterns/*/pattern.xml' ) as $file ) {
		if ( basename( dirname( $file ) ) === $skip ) {
			continue;
		}
		if ( preg_match( '#<' . $element . '>\s*([^<]*?)\s*</' . $element . '>#', (string) file_get_contents( $file ), $m ) ) {
			$values[] = html_entity_decode( $m[1], ENT_QUOTES | ENT_XML1 );
		}
	}
	return $values;
}

/**
 * Escape text for an XML element.
 *
 * @param string $text Text.
 * @return string
 */
function wpmozo_scaffold_xml( $text ) {
	return htmlspecialchars( $text, ENT_XML1 | ENT_QUOTES, 'UTF-8' );
}

// --refresh-blocks: the declared blocks follow the content.
if ( isset( $opts['refresh-blocks'] ) ) {
	$wrapper = wpmozo_pl_read_json( wpmozo_pl_content_path( $library, $slug ), $error );
	if ( ! is_file( $xml ) || null === $wrapper || ! isset( $wrapper['content'] ) || ! is_string( $wrapper['content'] ) ) {
		fwrite( STDERR, "Needs pattern.xml and a readable content.json\n" );
		exit( 1 );
	}
	$blocks = wpmozo_pl_block_names( $wrapper['content'] );
	$list   = "<blocks>\n" . implode( '', array_map( function ( $b ) {
		return "\t\t\t<block>" . htmlspecialchars( $b, ENT_XML1 | ENT_QUOTES, 'UTF-8' ) . "</block>\n";
	}, $blocks ) ) . "\t\t</blocks>";
	$text   = preg_replace( '#<blocks>.*?</blocks>#s', str_replace( '\\', '\\\\', str_replace( '$', '\\$', $list ) ), (string) file_get_contents( $xml ), 1, $count );
	if ( 1 !== $count ) {
		fwrite( STDERR, "No <blocks> element in $xml\n" );
		exit( 1 );
	}
	file_put_contents( $xml, $text );
	echo json_encode( array( 'file' => $xml, 'blocks' => $blocks ), JSON_UNESCAPED_SLASHES ) . "\n";
	exit( 0 );
}

// --bump: next revision, new file names.
if ( isset( $opts['bump'] ) ) {
	if ( ! is_file( $xml ) ) {
		fwrite( STDERR, "$xml does not exist\n" );
		exit( 1 );
	}
	$text = (string) file_get_contents( $xml );
	if ( ! preg_match( '#<revision>\s*(\d+)\s*</revision>#', $text, $m ) ) {
		fwrite( STDERR, "No <revision> in $xml\n" );
		exit( 1 );
	}
	$old  = (int) $m[1];
	$new  = $old + 1;
	$text = preg_replace( '#<revision>\s*\d+\s*</revision>#', "<revision>$new</revision>", $text, 1 );
	$text = preg_replace( '#(file="previews/' . preg_quote( $slug, '#' ) . ')\.' . $old . '(-full)?\.webp"#', '${1}.' . $new . '${2}.webp"', $text );
	file_put_contents( $xml, $text );
	echo json_encode(
		array(
			'file'     => $xml,
			'revision' => $new,
			'was'      => $old,
		),
		JSON_UNESCAPED_SLASHES
	) . "\n";
	exit( 0 );
}

foreach ( array( 'title', 'category' ) as $required ) {
	if ( empty( $opts[ $required ] ) ) {
		fwrite( STDERR, "Missing --$required\n" );
		exit( 2 );
	}
}
if ( is_file( $xml ) && ! isset( $opts['force'] ) ) {
	fwrite( STDERR, "$xml already exists (use --force to replace it, or --bump to start a new revision)\n" );
	exit( 1 );
}

$wrapper = wpmozo_pl_read_json( wpmozo_pl_content_path( $library, $slug ), $error );
if ( null === $wrapper || ! isset( $wrapper['content'] ) || ! is_string( $wrapper['content'] ) ) {
	fwrite( STDERR, "Run build-content.php first: content.json is $error\n" );
	exit( 1 );
}
$blocks = wpmozo_pl_block_names( $wrapper['content'] );
if ( ! $blocks ) {
	fwrite( STDERR, "The content uses no blocks\n" );
	exit( 1 );
}

$notes = array();

$since = isset( $opts['since'] ) ? $opts['since'] : '';
if ( '' === $since ) {
	$versions = wpmozo_scaffold_values( $library, 'since', $slug );
	usort( $versions, 'version_compare' );
	$since = $versions ? end( $versions ) : '1.0.0';
	$notes[] = "since $since (newest in this source)";
}
$wordpress = isset( $opts['wordpress'] ) ? $opts['wordpress'] : '';
if ( '' === $wordpress ) {
	$found     = wpmozo_scaffold_values( $library, 'wordpress', $slug );
	$wordpress = $found ? end( $found ) : '';
	if ( '' !== $wordpress ) {
		$notes[] = "wordpress $wordpress (as the newest pattern)";
	}
}
$order = isset( $opts['order'] ) ? (int) $opts['order'] : 0;
if ( $order < 1 ) {
	$orders  = array_map( 'intval', wpmozo_scaffold_values( $library, 'order', $slug ) );
	$order   = ( $orders ? max( $orders ) : 0 ) + 10;
	$notes[] = "order $order";
}
$tags = isset( $opts['tags'] ) ? array_filter( array_map( 'trim', explode( ',', $opts['tags'] ) ) ) : array( 'light' );
if ( ! isset( $opts['tags'] ) ) {
	$notes[] = 'tags light';
}
$keywords = isset( $opts['keywords'] ) ? array_filter( array_map( 'trim', explode( ',', $opts['keywords'] ) ) ) : array();
$layout   = isset( $opts['layout'] ) ? $opts['layout'] : 'full';

$lines   = array();
$lines[] = '<?xml version="1.0" encoding="UTF-8"?>';
$lines[] = '<pattern schema="1">';
$lines[] = "\t<slug>" . wpmozo_scaffold_xml( $slug ) . '</slug>';
$lines[] = "\t<revision>1</revision>";
$lines[] = "\t<type>section</type>";
$lines[] = "\t<title>" . wpmozo_scaffold_xml( $opts['title'] ) . '</title>';
if ( ! empty( $opts['description'] ) ) {
	$lines[] = "\t<description>" . wpmozo_scaffold_xml( $opts['description'] ) . '</description>';
}
$lines[] = "\t<category>" . wpmozo_scaffold_xml( $opts['category'] ) . '</category>';
if ( $tags ) {
	$lines[] = "\t<tags>" . implode( '', array_map( function ( $t ) {
		return '<tag>' . wpmozo_scaffold_xml( $t ) . '</tag>';
	}, $tags ) ) . '</tags>';
}
if ( $keywords ) {
	$lines[] = "\t<keywords>" . implode( '', array_map( function ( $k ) {
		return '<keyword>' . wpmozo_scaffold_xml( $k ) . '</keyword>';
	}, $keywords ) ) . '</keywords>';
}
$lines[] = "\t<access>" . ( 'lite' === $source ? 'free' : 'pro' ) . '</access>';
$lines[] = "\t<layout>" . wpmozo_scaffold_xml( $layout ) . '</layout>';
$lines[] = "\t<thumbnail file=\"previews/$slug.1.webp\" width=\"800\" height=\"600\"/>";
$lines[] = "\t<preview file=\"previews/$slug.1-full.webp\" width=\"1200\" height=\"675\"/>";
$lines[] = "\t<since>" . wpmozo_scaffold_xml( $since ) . '</since>';
$lines[] = "\t<order>$order</order>";
$lines[] = "\t<requires>";
if ( '' !== $wordpress ) {
	$lines[] = "\t\t<wordpress>" . wpmozo_scaffold_xml( $wordpress ) . '</wordpress>';
}
$lines[] = "\t\t<blocks>";
foreach ( $blocks as $block ) {
	$lines[] = "\t\t\t<block>" . wpmozo_scaffold_xml( $block ) . '</block>';
}
$lines[] = "\t\t</blocks>";
$lines[] = "\t</requires>";
$lines[] = '</pattern>';

file_put_contents( $xml, implode( "\n", $lines ) . "\n" );
echo json_encode(
	array(
		'file'     => $xml,
		'blocks'   => $blocks,
		'defaults' => $notes,
		'next'     => 'compile (with --bootstrap), then the gate: it writes the previews and the preview height',
	),
	JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT
) . "\n";
