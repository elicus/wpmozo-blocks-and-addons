/**
 * Post-build step: add a direct-access guard to generated PHP files.
 *
 * `wp-scripts build --blocks-manifest` regenerates build/blocks-manifest.php
 * without an ABSPATH check. This script inserts one right after the opening
 * `<?php` tag. It is safe to run more than once.
 *
 * Runs automatically after `npm run build` (the "postbuild" script).
 */
const fs = require( 'fs' );
const path = require( 'path' );

const root = path.resolve( __dirname, '..', '..' );
const files = [ 'build/blocks-manifest.php' ];
const guard =
	"if ( ! defined( 'ABSPATH' ) ) {\n\texit; // Exit if accessed directly.\n}\n";

let failed = false;

for ( const relative of files ) {
	const file = path.join( root, relative );

	if ( ! fs.existsSync( file ) ) {
		console.error( `add-abspath-guard: ${ relative } not found.` );
		failed = true;
		continue;
	}

	const source = fs.readFileSync( file, 'utf8' );

	if ( source.includes( "defined( 'ABSPATH' )" ) ) {
		console.log( `add-abspath-guard: ${ relative } already guarded.` );
		continue;
	}

	if ( ! source.startsWith( '<?php\n' ) ) {
		console.error(
			`add-abspath-guard: ${ relative } does not start with "<?php".`
		);
		failed = true;
		continue;
	}

	fs.writeFileSync( file, source.replace( '<?php\n', `<?php\n${ guard }` ) );
	console.log( `add-abspath-guard: guard added to ${ relative }.` );
}

process.exitCode = failed ? 1 : 0;
