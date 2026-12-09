/**
 * Live preview: the pattern as a real front-end page.
 *
 * Stored pattern content has the editor-generated parts stripped (the block ID that scopes each
 * WPMozo block's CSS, and the wrapper CSS stored in `wrapStyle`). So the preview does what Insert
 * does: rebuild the blocks with fresh IDs, work out each block's wrapper CSS with the same function
 * the blocks use, and post the result to the server, which checks it again and answers with a preview
 * page URL (class-mozo-bna-library-preview.php).
 */
import apiFetch from '@wordpress/api-fetch';
import { getBlockType, serialize } from '@wordpress/blocks';
import { prepareBlocks } from './importer';
import { fetchPattern } from './api';

/**
 * Wrapper CSS of every block that stores it, collected the way the front end collects `wrapStyle`.
 *
 * @param {Array}  blocks Rebuilt blocks.
 * @param {Array}  css    CSS strings (mutated).
 * @param {Object} utils  window.WPMozoBNAUtils.
 */
function collectWrapperCss( blocks, css, utils ) {
	for ( const block of blocks ) {
		if (
			utils?.getWrapperProps &&
			block.attributes?.ID &&
			getBlockType( block.name )?.attributes?.wrapStyle
		) {
			const style = utils.getWrapperProps( block.attributes ).wrapStyle;
			if ( style ) {
				css.push( style );
			}
		}
		collectWrapperCss( block.innerBlocks || [], css, utils );
	}
}

/**
 * URL of a pattern's live preview page.
 *
 * @param {string} id Pattern id, "<source>/<slug>".
 * @return {Promise<string>} Preview page URL.
 */
export async function createLivePreview( id ) {
	// CDN image URLs: previewing never copies images into the Media Library.
	const { content } = await fetchPattern( id, true );
	const blocks = prepareBlocks( content );
	const css = [];
	collectWrapperCss( blocks, css, window.WPMozoBNAUtils );
	const { url } = await apiFetch( {
		path: '/wpmozo/v1/library/preview',
		method: 'POST',
		data: { id, content: serialize( blocks ), css: css.join( '\n' ) },
	} );
	return url;
}
