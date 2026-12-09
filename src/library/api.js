/**
 * REST client for the Pattern Library (docs/pattern-library/rest-api.md).
 */
import apiFetch from '@wordpress/api-fetch';

let catalogRequest = null;

/**
 * Catalog for the current user, fetched once per editor session.
 *
 * @param {boolean} refresh Fetch again (after an error, for example).
 * @return {Promise<Object>} Catalog.
 */
export function fetchCatalog( refresh = false ) {
	if ( refresh || ! catalogRequest ) {
		catalogRequest = apiFetch( {
			path: '/wpmozo/v1/library/catalog',
		} ).catch( ( error ) => {
			catalogRequest = null;
			throw error;
		} );
	}
	return catalogRequest;
}

/**
 * Content of one pattern. Never cached: the server re-checks access every time.
 *
 * @param {string}  id      Pattern id, "<source>/<slug>".
 * @param {boolean} preview Keep the CDN image URLs. Without it (insert) the server copies the images
 *                          into the Media Library, once per image, and the content uses the copies.
 * @return {Promise<Object>} { id, revision, blocks, content, media }, media being the Media Library
 *                          copies used: [ { id, url } ].
 */
export function fetchPattern( id, preview = false ) {
	const [ source, slug ] = id.split( '/' );
	return apiFetch( {
		path: `/wpmozo/v1/library/patterns/${ encodeURIComponent(
			source
		) }/${ encodeURIComponent( slug ) }${ preview ? '?media=cdn' : '' }`,
	} );
}
