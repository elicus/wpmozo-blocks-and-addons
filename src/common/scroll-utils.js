/**
 * Shared scroll helpers for the WPMozo scroll blocks
 * (horizontal scrolling posts, wavy gallery, scroll stack cards, scrolling zoom gallery).
 * Bundled into each block's frontend/editor script. The scroll watching itself is done by
 * the shared helper includes/assets/js/wpmozo-bna-scroll.js (window.wpmozoBnaScroll).
 */
import $ from 'jquery';

// Get the blocks to (re)init: only the changed block when the event names one, else all.
export function wpmozoBnaGetBlocksFromEvent(event, selector) {
	const blockId = event?.detail?.clientId;
	if ( blockId ) {
		return $( `#block-${blockId}` ).filter( selector );
	}
	return $( selector );
}

/*
 * Scroll watchers must be measured again in page order, otherwise a pin created later
 * (e.g. after images load) is not counted for the pins below it. Shared and
 * debounced across all WPMozo scroll blocks.
 */
export function wpmozoBnaRefreshScroll() {
	clearTimeout( window.wpmozoBnaScrollRefreshTimer );
	window.wpmozoBnaScrollRefreshTimer = setTimeout( () => {
		if ( window.wpmozoBnaScroll ) {
			window.wpmozoBnaScroll.refreshAll();
		}
	}, 100 );
}

// Refresh once when the element enters the viewport (one observer per element).
export function wpmozoBnaObserveForRefresh(element) {
	if ( ! element ) {
		return;
	}
	const oldObserver = $( element ).data( 'wpmozoBnaRefreshObserver' );
	if ( oldObserver ) {
		oldObserver.disconnect();
	}
	let wasVisible = false;
	const observer = new IntersectionObserver( function(entries) {
		entries.forEach( function(entry) {
			if ( entry.isIntersecting && ! wasVisible ) {
				wpmozoBnaRefreshScroll();
			}
			wasVisible = entry.isIntersecting;
		} );
	} );
	observer.observe( element );
	$( element ).data( 'wpmozoBnaRefreshObserver', observer );
}
