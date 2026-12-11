import $ from 'jquery';
import { wpmozoBnaGetBlocksFromEvent, wpmozoBnaRefreshScroll, wpmozoBnaObserveForRefresh } from '../../common/scroll-utils';

$(document).ready(function ($) {

	// Editor: re-init only the block whose props changed.
	window.addEventListener('WPMozoScrollZoomGalleryPropsChanged', (event) => {
		wpmozoBnaGetBlocksFromEvent(event, '.wp-block-wpmozo-scrolling-zoom-gallery').each(function () {
			initScrollZoomGallery($(this));
		});
	});

	// Initial Scroll setup
	$('.wp-block-wpmozo-scrolling-zoom-gallery').each(function () {
		initScrollZoomGallery($(this));
	});

});

/*
 * While the gallery is held in place, the page scroll moves the camera through the images:
 * the inner layer comes forward in one step per image, and each image fades in, starting
 * one second after the previous one. Times are in seconds of the whole scroll range.
 */
function initScrollZoomGallery($gallery) {
	let $scroller     = $gallery.find('.wpmozo_scroll_zoom_gallery_scroller'),
		$wrapper     = $gallery.find('.wpmozo_scroll_zoom_gallery_wrapper'),
		$innerObj     = $gallery.find('.wpmozo_scroll_zoom_gallery_inner'),
		$images       = $gallery.find('.wpmozo_scroll_zoom_gallery_item'),
		startOpacity  = parseFloat($scroller.attr('data-start_opacity')),
		imageCount    = $images.length;

	// No start opacity set: images stay fully visible.
	if (isNaN(startOpacity)) {
		startOpacity = 1;
	}

	// Cleanup a previous init if any.
	const oldWatcher = $scroller.data('wpmozoBnaScroll');
	if (oldWatcher) {
		oldWatcher.kill();
	}

	const stepLength = imageCount * 2,
		totalLength  = imageCount * stepLength;

	function render(time) {
		// Inner layer: step i moves it forward to (i + 1) * 200 + 100.
		let innerZ = 0;
		for (let i = 0; i < imageCount; i++) {
			const stepDone = Math.min(1, Math.max(0, (time - i * stepLength) / stepLength));
			if (0 === stepDone) {
				break;
			}
			innerZ += ((i + 1) * 200 + 100 - innerZ) * stepDone;
		}
		$innerObj[0].style.transform = `translate3d(0px, 0px, ${innerZ}px)`;

		// Image i sits at -(i + 1) * 200 and fades in from second i.
		$images.each(function (i) {
			const fadeDone = Math.min(1, Math.max(0, (time - i) / stepLength));
			this.style.transform = `translate3d(0px, 0px, ${-(i + 1) * 200}px)`;
			this.style.opacity = startOpacity + (1 - startOpacity) * fadeDone;
		});
	}

	const watcher = window.wpmozoBnaScroll.create({
		trigger: $scroller[0],
		start: 'top top',
		end: '+=' + (imageCount * 150) + '%',
		scrub: 1,
		pin: true,
		onEnter: function() { $('html').addClass('wpmozo_hide_scrollbar'); },
		onLeave: function() { $('html').removeClass('wpmozo_hide_scrollbar'); },
		onEnterBack: function() { $('html').addClass('wpmozo_hide_scrollbar'); },
		onLeaveBack: function() { $('html').removeClass('wpmozo_hide_scrollbar'); },
		onProgress: (progress) => render(progress * totalLength)
	});
	$scroller.data('wpmozoBnaScroll', watcher);

	wpmozoBnaObserveForRefresh($wrapper[0]);
	wpmozoBnaRefreshScroll();
}
