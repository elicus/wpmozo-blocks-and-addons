#!/usr/bin/env node
/**
 * Make a Pattern Library pattern from a designed page, in one command (Pattern Library authoring tool).
 *
 * Usage:
 *   node tools/pattern-library/new-pattern.cjs --source=lite|pro --slug=<slug> --post=<post-id>
 *       --title="…" --category=<id> [--description="…"] [--tags=light,dark] [--keywords=a,b]
 *       [--order=<n>] [--since=<x.y.z>] [--wordpress=">=7.1"] [--layout=full]
 *       [--html=<exported.html>] [--no-gate] [--storage-state=<file>]
 *   node tools/pattern-library/new-pattern.cjs --source=… --slug=<slug> --post=<post-id> --update
 *
 * New pattern, in order (each step stops the run when it fails):
 *   1. export.cjs        the designed page's markup (or --html: markup you already exported)
 *   2. build-content.php patterns/<slug>/content.json, images and demo values turned into tokens
 *   3. scaffold-pattern.php  patterns/<slug>/pattern.xml, everything derivable filled in
 *   4. compile.php --bootstrap   catalog.json (the previews don't exist yet)
 *   5. gate.cjs          quality gate on the site; writes both previews and the preview height into pattern.xml
 *   6. compile.php, compile.php --check   the final catalog, then the strict check
 * --no-gate stops after step 4 (no browser, no site needed).
 *
 * --update changes a released pattern: it first raises the revision (and the preview file names), then runs the
 * same steps with the declared blocks refreshed from the new content. Title and metadata stay as they are.
 *
 * Settings come from tools/pattern-library/.env (see .env.example) or the environment:
 * WPMOZO_SITE_URL, WPMOZO_AUTH_STATE, WPMOZO_CDN_DIR. Not shipped: tools/ is not in the release zip.
 */
/* eslint-disable no-console -- A command-line tool reports on the console. */
const fs = require( 'fs' );
const os = require( 'os' );
const path = require( 'path' );
const { spawnSync } = require( 'child_process' );

const toolDir = __dirname;
const lite = path.resolve( toolDir, '../..' );

// .env: KEY=VALUE lines; the real environment wins.
const envFile = path.join( toolDir, '.env' );
if ( fs.existsSync( envFile ) ) {
	for ( const line of fs.readFileSync( envFile, 'utf8' ).split( /\r?\n/ ) ) {
		const match = line.match( /^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/ );
		if ( match && ! line.trim().startsWith( '#' ) && process.env[ match[ 1 ] ] === undefined ) {
			process.env[ match[ 1 ] ] = match[ 2 ].replace( /^["']|["']$/g, '' );
		}
	}
}

const options = {};
for ( const arg of process.argv.slice( 2 ) ) {
	const match = arg.match( /^--([a-z-]+)(?:=([\s\S]*))?$/ );
	if ( ! match ) {
		console.error( `Unexpected argument: ${ arg }` );
		process.exit( 2 );
	}
	options[ match[ 1 ] ] = match[ 2 ] === undefined ? true : match[ 2 ];
}

const fail = ( message, code = 1 ) => {
	console.error( message );
	process.exit( code );
};
const ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const source = options.source;
const slug = options.slug;
if ( ! ID.test( source || '' ) || ! [ 'lite', 'pro' ].includes( source ) ) {
	fail( '--source must be lite or pro', 2 );
}
if ( ! ID.test( slug || '' ) || slug.length > 64 ) {
	fail( '--slug: lowercase letters, digits and single hyphens, at most 64 characters', 2 );
}
const update = !! options.update;
if ( ! options.html && ! /^\d+$/.test( options.post || '' ) ) {
	fail( 'Give --post=<post-id> of the designed page (or --html=<exported markup>)', 2 );
}
if ( ! update && ( ! options.title || ! options.category ) ) {
	fail( 'A new pattern needs --title and --category', 2 );
}
const cdn = process.env.WPMOZO_CDN_DIR;
if ( ! cdn || ! fs.existsSync( cdn ) ) {
	fail( 'Set WPMOZO_CDN_DIR (the CDN patterns folder that holds lite/ and pro/) in tools/pattern-library/.env', 2 );
}
const library = path.join( cdn, source );
const liteLibrary = path.join( lite, 'includes', 'library' );
const patternDir = path.join( library, 'patterns', slug );
const noGate = !! options[ 'no-gate' ];
const site = process.env.WPMOZO_SITE_URL;
const auth = options[ 'storage-state' ] || process.env.WPMOZO_AUTH_STATE;
if ( ! noGate && ! site ) {
	fail( 'Set WPMOZO_SITE_URL (or use --no-gate)', 2 );
}
if ( update && ! fs.existsSync( path.join( patternDir, 'pattern.xml' ) ) ) {
	fail( `--update: ${ patternDir }/pattern.xml does not exist`, 2 );
}
if ( ! update && fs.existsSync( patternDir ) ) {
	fail( `${ patternDir } already exists. To change a released pattern use --update; never reuse a slug.`, 2 );
}

let step = 0;
const run = ( label, command, args ) => {
	step++;
	console.log( `\n[${ step }] ${ label }` );
	const result = spawnSync( command, args, { stdio: 'inherit', cwd: lite } );
	if ( result.status !== 0 ) {
		fail( `\nStopped: step ${ step } (${ label }) failed. Fix it and run the command again.` );
	}
};
const php = ( script, args ) => run( script, 'php', [ path.join( toolDir, script ), ...args ] );
const common = [ `--source=${ source }`, `--library=${ library }` ];
const compileArgs = [ ...common, `--lite-library=${ liteLibrary }` ];

if ( update ) {
	php( 'scaffold-pattern.php', [ ...common, `--slug=${ slug }`, '--bump' ] );
}

let html = options.html;
if ( html ) {
	html = path.resolve( html );
} else {
	html = path.join( os.tmpdir(), `wpmozo-${ slug }.html` );
	const exportArgs = [ path.join( toolDir, 'export.cjs' ), site, options.post, html ];
	if ( auth ) {
		exportArgs.push( `--storage-state=${ auth }` );
	}
	if ( ! site ) {
		fail( 'Set WPMOZO_SITE_URL, or pass --html=<exported markup>', 2 );
	}
	run( 'export.cjs', 'node', exportArgs );
}

php( 'build-content.php', [ ...common, `--lite-library=${ liteLibrary }`, ...( source === 'pro' ? [ `--lite-media=${ path.join( cdn, 'lite' ) }` ] : [] ), `--slug=${ slug }`, `--in=${ html }` ] );

if ( update ) {
	php( 'scaffold-pattern.php', [ ...common, `--slug=${ slug }`, '--refresh-blocks' ] );
} else {
	const scaffold = [ ...common, `--slug=${ slug }`, `--title=${ options.title }`, `--category=${ options.category }` ];
	for ( const key of [ 'description', 'tags', 'keywords', 'order', 'since', 'wordpress', 'layout' ] ) {
		if ( typeof options[ key ] === 'string' ) {
			scaffold.push( `--${ key }=${ options[ key ] }` );
		}
	}
	php( 'scaffold-pattern.php', scaffold );
}

php( 'compile.php', [ ...compileArgs, '--bootstrap' ] );

if ( noGate ) {
	console.log( '\nStopped after the catalog (--no-gate). Still to do: node tools/pattern-library/gate.cjs … --previews=…, then compile.php and compile.php --check.' );
	process.exit( 0 );
}

const log = path.join( os.tmpdir(), `wpmozo-gate-${ slug }.json` );
const gate = [ path.join( toolDir, 'gate.cjs' ), site, `${ source }/${ slug }`, `--log=${ log }`, `--previews=lite:${ path.join( cdn, 'lite' ) }/,pro:${ path.join( cdn, 'pro' ) }/` ];
if ( auth ) {
	gate.push( `--storage-state=${ auth }` );
}
run( 'gate.cjs (quality checks, previews, preview height)', 'node', gate );

php( 'compile.php', compileArgs );
php( 'compile.php', [ ...compileArgs, '--check' ] );

console.log( `\nDone: ${ source }/${ slug }` );
console.log( `  ${ patternDir }/pattern.xml, content.json` );
console.log( `  ${ library }/catalog.json, data/strings.php, previews/${ slug }.*` );
console.log( `Gate log: ${ log }` );
console.log( 'Still yours: look at both previews and the pattern in the library, and fill in the description, keywords and tags if you left them out.' );
