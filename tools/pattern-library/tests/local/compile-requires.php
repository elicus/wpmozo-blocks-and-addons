<?php
/**
 * compile.php computes requires.lite / requires.pro from tools/pattern-library/block-versions.json
 * (PL-D40). Development tool, not shipped; no WordPress and no download needed.
 *
 * Usage (from the Lite repository root):
 *   php tools/pattern-library/tests/local/compile-requires.php --cdn=<wpmozo-cdn folder> [--pro-repo=<Pro plugin folder>]
 *
 * - --pro-repo defaults to the sibling folder ../wpmozo-blocks-and-addons-pro (or WPMOZO_PRO_REPO).
 * - Compiles copies of the CDN's Lite and Pro sources in a temporary folder; the CDN is never changed.
 *
 * Exit code: 0 every check passed, 1 a check failed, 2 usage error.
 *
 * @package WPMozo_Blocks_And_Addons
 */

// phpcs:disable WordPress.WP.AlternativeFunctions, WordPress.Security.EscapeOutput, WordPress.PHP.DiscouragedPHPFunctions -- A CLI test tool.

if ( 'cli' !== PHP_SAPI ) {
	exit( 2 );
}
define( 'WPMOZO_PL_TOOL_TEST', true );

$tools = dirname( __DIR__, 2 );
$lite  = dirname( $tools, 2 );
require $tools . '/lib/compile-catalog.php';

$opts = getopt( '', array( 'cdn:', 'pro-repo:' ) );
$cdn  = empty( $opts['cdn'] ) ? '' : rtrim( $opts['cdn'], '/' ) . '/wpmozo-blocks-and-addons/patterns/';
if ( '' === $cdn || ! is_file( $cdn . 'lite/catalog.json' ) || ! is_file( $cdn . 'pro/catalog.json' ) ) {
	fwrite( STDERR, "Usage: php compile-requires.php --cdn=<wpmozo-cdn folder> [--pro-repo=<Pro plugin folder>]\n" );
	exit( 2 );
}
if ( ! empty( $opts['pro-repo'] ) ) {
	$pro_repo = $opts['pro-repo'];
} elseif ( getenv( 'WPMOZO_PRO_REPO' ) ) {
	$pro_repo = getenv( 'WPMOZO_PRO_REPO' );
} else {
	$pro_repo = dirname( $lite ) . '/wpmozo-blocks-and-addons-pro';
}

$results = array();
$check   = function ( $name, $ok, $detail = null ) use ( &$results ) {
	$results[] = array( $name, (bool) $ok, $ok ? null : $detail );
};

// 1. The map lists every WPMozo block of both plugins, with the right plugin, at or above the floor.
$map = wpmozo_pl_read_json( $tools . '/block-versions.json', $error );
$check( 'block-versions.json is valid JSON with "floor" and "blocks"', is_array( $map ) && isset( $map['floor']['lite'], $map['floor']['pro'], $map['blocks'] ), $error );
foreach ( array(
	'lite' => $lite,
	'pro'  => $pro_repo,
) as $plugin => $folder ) {
	$files = glob( $folder . '/src/blocks/*/block.json' );
	if ( ! $files ) {
		$check( "$plugin blocks found in $folder/src/blocks", false, 'folder missing: pass --pro-repo' );
		continue;
	}
	$wrong = array();
	foreach ( $files as $file ) {
		$name = json_decode( (string) file_get_contents( $file ), true )['name'];
		$item = isset( $map['blocks'][ $name ] ) ? $map['blocks'][ $name ] : null;
		if ( ! $item || $plugin !== $item['plugin'] || version_compare( $item['since'], $map['floor'][ $plugin ], '<' ) ) {
			$wrong[ $name ] = $item;
		}
	}
	$check( 'every ' . count( $files ) . " $plugin block is in the map as $plugin, at or above the floor", ! $wrong, $wrong );
}

// 2. The computation itself.
$sample = array(
	'floor'  => array(
		'lite' => '1.10.0',
		'pro'  => '1.2.0',
	),
	'blocks' => array(
		'wpmozo/a' => array(
			'plugin' => 'lite',
			'since'  => '1.10.0',
		),
		'wpmozo/b' => array(
			'plugin' => 'lite',
			'since'  => '1.11.0',
		),
		'wpmozo/p' => array(
			'plugin' => 'pro',
			'since'  => '1.3.0',
		),
		'wpmozo/q' => array(
			'plugin' => 'pro',
			'since'  => '1.2.0',
		),
	),
);
$none   = array(
	'lite' => null,
	'pro'  => null,
);
$cases  = array(
	array( 'blocks at the floor need nothing', array( 'core/group', 'wpmozo/a' ), $none, 'free', array( '', '' ), 0 ),
	array( 'a newer Lite block raises requires.lite', array( 'wpmozo/a', 'wpmozo/b' ), $none, 'free', array( '1.11.0', '' ), 0 ),
	array( 'a Pro pattern gets both, from the highest blocks', array( 'wpmozo/b', 'wpmozo/p', 'wpmozo/q' ), $none, 'pro', array( '1.11.0', '1.3.0' ), 0 ),
	array(
		'a higher <lite> in pattern.xml wins',
		array( 'wpmozo/b' ),
		array(
			'lite' => '>=1.12',
			'pro'  => null,
		),
		'free',
		array( '1.12', '' ),
		0,
	),
	array(
		'a lower <lite> in pattern.xml doesn\'t lower it',
		array( 'wpmozo/b' ),
		array(
			'lite' => '1.10.5',
			'pro'  => null,
		),
		'free',
		array( '1.11.0', '' ),
		0,
	),
	array( 'a block missing from the map fails', array( 'wpmozo/zz' ), $none, 'pro', array( '', '' ), 1 ),
	array( 'a Pro block in a free pattern fails', array( 'wpmozo/p' ), $none, 'free', null, 2 ),
	array( 'core blocks are not looked up', array( 'core/paragraph', 'core/group' ), $none, 'free', array( '', '' ), 0 ),
);
foreach ( $cases as $case ) {
	list( $name, $blocks, $explicit, $access, $want, $failures ) = $case;
	$problems = array();
	$got      = wpmozo_pl_required_versions(
		$sample,
		$blocks,
		$explicit,
		$access,
		function ( $message ) use ( &$problems ) {
			$problems[] = $message;
		}
	);
	$check(
		"required versions: $name",
		count( $problems ) === $failures && ( null === $want || array(
			'lite' => $want[0],
			'pro'  => $want[1],
		) === $got ),
		array(
			'got'      => $got,
			'problems' => $problems,
		)
	);
}

// 3. Whole compiles of temporary copies of the CDN sources.
$tmp         = sys_get_temp_dir() . '/wpmozo-compile-requires-' . getmypid() . '/';
$copy_source = function ( $source ) use ( $cdn, $tmp ) {
	$to = $tmp . $source . '/';
	$it = new RecursiveIteratorIterator( new RecursiveDirectoryIterator( $cdn . $source, FilesystemIterator::SKIP_DOTS ), RecursiveIteratorIterator::SELF_FIRST );
	foreach ( $it as $file ) {
		$target = $to . substr( $file->getPathname(), strlen( $cdn . $source ) + 1 );
		if ( $file->isDir() ) {
			@mkdir( $target, 0777, true );
		} else {
			@mkdir( dirname( $target ), 0777, true );
			copy( $file->getPathname(), $target );
		}
	}
	return $to;
};
$first_slug  = function ( $library ) {
	$folders = glob( $library . 'patterns/*', GLOB_ONLYDIR );
	sort( $folders );
	return basename( $folders[0] );
};
// Add elements to a pattern's <requires>, before <plugin> or <blocks> (the schema's order).
$add_requires = function ( $library, $slug, $xml ) {
	$file = $library . 'patterns/' . $slug . '/pattern.xml';
	$text = (string) file_get_contents( $file );
	$at   = strpos( $text, '<plugin ' );
	$at   = false === $at ? strpos( $text, '<blocks>' ) : $at;
	$line = strrpos( substr( $text, 0, $at ), "\n" ) + 1;
	file_put_contents( $file, substr( $text, 0, $line ) . "\t\t$xml\n" . substr( $text, $line ) );
};
$compile      = function ( $source, $library ) use ( $lite ) {
	$result  = wpmozo_pl_compile( $source, $library, $lite . '/includes/library/', 'lite' === $source ? 'wpmozo-blocks-and-addons' : 'wpmozo-blocks-and-addons-pro', false );
	$catalog = is_file( $library . 'catalog.json' ) ? json_decode( (string) file_get_contents( $library . 'catalog.json' ), true ) : null;
	$by_slug = array();
	foreach ( $catalog ? $catalog['patterns'] : array() as $entry ) {
		$by_slug[ $entry['slug'] ] = $entry;
	}
	return array( $result, $by_slug );
};

try {
	foreach ( array( 'lite', 'pro' ) as $source ) {
		$library            = $copy_source( $source );
		list( $base, $was ) = $compile( $source, $library );
		$extra              = array();
		foreach ( $was as $slug => $entry ) {
			if ( isset( $entry['requires']['pro'] ) || ( isset( $entry['requires']['lite'] ) && '' !== $entry['requires']['lite'] ) ) {
				$extra[ $slug ] = $entry['requires'];
			}
		}
		$check( "$source: the current patterns compile, with no requirement above the floor", ! $base['problems'] && ! $extra && $was, array( $base['problems'], $extra ) );

		$slug = $first_slug( $library );
		$add_requires( $library, $slug, '<lite>&gt;=1.12</lite>' . ( 'pro' === $source ? '<pro>1.4.0</pro>' : '' ) );
		list( $raised, $now ) = $compile( $source, $library );
		$want                 = 'pro' === $source ? array( '1.12', '1.4.0' ) : array( '1.12', null );
		$check(
			"$source/$slug: <lite>" . ( 'pro' === $source ? ' and <pro>' : '' ) . ' above the floor reach catalog.json',
			! $raised['problems'] && isset( $now[ $slug ]['requires'] ) && $want[0] === $now[ $slug ]['requires']['lite'] && $want[1] === ( isset( $now[ $slug ]['requires']['pro'] ) ? $now[ $slug ]['requires']['pro'] : null ),
			array( $raised['problems'], isset( $now[ $slug ] ) ? $now[ $slug ]['requires'] : null )
		);
		if ( 'lite' === $source ) {
			$add_requires( $library, $slug, '<pro>1.4.0</pro>' );
			list( $refused ) = $compile( $source, $library );
			$check( "lite/$slug: a free pattern that requires Pro is refused", (bool) preg_grep( '/can.t require WPMozo Pro/', $refused['problems'] ), $refused['problems'] );
		}
	}
} finally {
	$it = new RecursiveIteratorIterator( new RecursiveDirectoryIterator( $tmp, FilesystemIterator::SKIP_DOTS ), RecursiveIteratorIterator::CHILD_FIRST );
	foreach ( is_dir( $tmp ) ? $it : array() as $file ) {
		$file->isDir() ? rmdir( $file->getPathname() ) : unlink( $file->getPathname() );
	}
	if ( is_dir( $tmp ) ) {
		rmdir( $tmp );
	}
}

$failed = 0;
foreach ( $results as $result ) {
	list( $name, $ok, $detail ) = $result;
	echo ( $ok ? '  ok    ' : '  FAIL  ' ) . $name . "\n";
	if ( ! $ok ) {
		++$failed;
		echo '    ' . json_encode( $detail, JSON_UNESCAPED_SLASHES ) . "\n"; // phpcs:ignore WordPress.WP.AlternativeFunctions.json_encode_json_encode
	}
}
echo "\n" . ( count( $results ) - $failed ) . " passed, $failed failed\n";
exit( $failed ? 1 : 0 );
