import $ from 'jquery';
import { wpmozoBnaGetBlocksFromEvent, wpmozoBnaRefreshScroll, wpmozoBnaObserveForRefresh } from '../../common/scroll-utils';

$(document).ready(function () {

	// Editor: re-init only the block whose props changed.
	window.addEventListener('WPMozoScrollPostsPropsChanged', (event) => {
		wpmozoBnaGetBlocksFromEvent(event, '.wp-block-wpmozo-horizontal-scrolling-posts').each(function () {
			initHorizontalScrollPost($(this));
		});
	});

	// Initial Scroll setup
	$('.wp-block-wpmozo-horizontal-scrolling-posts').each(function () {
		initHorizontalScrollPost($(this));
	});
});

function initHorizontalScrollPost($section){
	let $container       = $section.find('.wpmozo-sticky-posts-wrapper'),
		$scroller        = $section.find( '.wpmozo-sticky-posts-scroller' ),
		scrollableWidth  = $container[0].scrollWidth,
		visibleWidth     = $container.outerWidth(),
		totalScroll      = scrollableWidth - visibleWidth;

	let triggerPosition  = $container.attr( 'data-animation_start_element_pos' ) || 'center',
		viewPortPosition = $container.attr( 'data-animation_start_viewport_pos' ) || 'center';

	$scroller.imagesLoaded(function () {
		// Stop an earlier init of this block (editor re-init).
		const oldWatcher = $scroller.data( 'wpmozoBnaScroll' );
		if ( oldWatcher ) {
			oldWatcher.kill();
		}

		// Hold the posts in place and slide them left while the page scrolls.
		const watcher = window.wpmozoBnaScroll.create( {
			trigger: $scroller[0],
			pin: true,
			start: `${triggerPosition} ${viewPortPosition}`,
			end: () => `+=${totalScroll}`,
			scrub: true,
			onProgress: ( progress ) => {
				$container[0].style.transform = `translate3d(${ -totalScroll * progress }px, 0px, 0px)`;
			}
		} );
		$scroller.data( 'wpmozoBnaScroll', watcher );
		// Created after images load, so re-sort to keep page order for the pins below.
		wpmozoBnaRefreshScroll();
	});
	wpmozoBnaObserveForRefresh($container[0]);
}