/**
 * pattern.xml helpers shared by the Pattern Library tools (Node, not shipped).
 */
const fs = require( 'fs' );

/**
 * Set the height of a pattern's <preview> element: the gate captures the real size, so nobody copies it.
 * Only the element whose file is the one just captured is changed, and only its height attribute.
 *
 * @param {string} xmlPath Path of pattern.xml.
 * @param {string} file    The preview file as pattern.xml names it, e.g. "previews/<slug>.1-full.webp".
 * @param {number} height  Captured height in pixels.
 * @return {string} What happened: "updated", "unchanged", or why nothing was changed.
 */
function setPreviewHeight( xmlPath, file, height ) {
	if ( ! fs.existsSync( xmlPath ) ) {
		return 'pattern.xml not found, nothing written';
	}
	if ( ! Number.isInteger( height ) || height < 1 ) {
		return 'invalid height, nothing written';
	}
	const xml = fs.readFileSync( xmlPath, 'utf8' );
	const element = new RegExp(
		'(<preview\\b[^>]*\\bfile="' +
			file.replace( /[.*+?^${}()|[\]\\]/g, '\\$&' ) +
			'"[^>]*\\bheight=")(\\d+)(")'
	);
	const match = xml.match( element );
	if ( ! match ) {
		return `no <preview file="${ file }"> with a height in pattern.xml, nothing written`;
	}
	if ( Number( match[ 2 ] ) === height ) {
		return 'unchanged';
	}
	fs.writeFileSync( xmlPath, xml.replace( element, `$1${ height }$3` ) );
	return `updated ${ match[ 2 ] } -> ${ height }`;
}

module.exports = { setPreviewHeight };
