jQuery(document).ready(function ($) {

	// On change on props, update the slider again.
	window.addEventListener('WPMozoScrollTextPropsChanged', () => {
		$('.wp-block-wpmozo-scroll-text').each(function () {
			wpmozoInitScrollTextBlock($(this));
		});
	});

	$('.wp-block-wpmozo-scroll-text').each(function () {
		wpmozoInitScrollTextBlock($(this));
	});
});

// Init scroll text block.
function wpmozoInitScrollTextBlock($thisObj) {

	let $wrapObj = $thisObj.find('.wpmozo-scroll-text-wrap');
	const blockId = $thisObj.attr('data-block');

	// Get variables from data attrs.
	let $innerWrap = $wrapObj.find('.wpmozo-scroll-text-inner'),
		originalText = $innerWrap.text().trim(),
		effect = $wrapObj.attr('data-scroll_effect') || 'fade',
		splitType = $wrapObj.attr('data-split') || 'word';

	// Animation values.
	let startOne = $wrapObj.attr('data-animation_start_element_pos') || '0%',
		startTwo = $wrapObj.attr('data-animation_start_viewport_pos') || '80%',
		endOne = $wrapObj.attr('data-animation_end_element_pos') || '0%',
		endTwo = $wrapObj.attr('data-animation_end_viewport_pos') || '40%'; // we can use top, center, bottom too.

	let start = startOne + ' ' + startTwo,
		end = endOne + ' ' + endTwo;

	// Add effect class.
	$innerWrap.removeClass(function (index, className) {
    	return (className.match(/\bwpmozo_scroll\S*/g) || []).join(' ');
	});
	$innerWrap.addClass(`wpmozo_scroll_${splitType}_${effect}`);
	$innerWrap.html('');

	let spans = [];
	if ('letter' === splitType) {
		// Split words first.
		let words = originalText.split(/\s+/);

		words.forEach((word, wIdx) => {
			// Create word span.
			let wordSpan = jQuery('<span>', {class: 'wpmozo_st_word'});

			// Split letters inside word.
			for (let i = 0; i < word.length; i++) {
				let letterSpan = jQuery('<span>', {
					class: 'wpmozo_st_letter',
					text: word[i]
				});

				wordSpan.append(letterSpan);
				spans.push(letterSpan[0]); // Spans the scroll reveals.
			}

			// Add space inside the same wordSpan (not as a separate span).
			if (wIdx !== words.length - 1) {
				let spaceSpan = jQuery('<span>', {
					class: 'wpmozo_st_letter',
					text: '\u00A0'
				});

				wordSpan.append(spaceSpan);
				spans.push(spaceSpan[0]); // Spans the scroll reveals.
			}

			$innerWrap.append(wordSpan);
		});
	} else {
		// Split by words
		originalText.split(/\s+/).forEach((word, i, arr) => {
			let span = jQuery('<span>', {
				class: 'wpmozo_st_word',
				text: word + (i === arr.length - 1 ? '' : ' ')
			});

			$innerWrap.append(span);
			spans.push(span[0]); // Spans the scroll reveals.
		});
	}

	// Stop the watchers of an earlier init of this block (editor re-init).
	($thisObj.data('wpmozoBnaScrollText') || []).forEach((watcher) => watcher.kill());

	// Scroll: the spans turn on one after another between start and end.
	const watchers = [wpmozoScrollTextWatch(`tl-${blockId}`, $thisObj[0], start, end, spans, 'visible')];

	// 3D flip: after the end, the spans flip out one after another.
	if ('3d_flip' === effect) {
		watchers.push(wpmozoScrollTextWatch(`tl-${blockId}-2`, $thisObj[0], end, '', spans, 'reverse'));
	}

	$thisObj.data('wpmozoBnaScrollText', watchers);
}

/**
 * Adds a class to each span in turn as the page scrolls from start to end,
 * and removes it again when scrolling back. Span i has the class once the
 * scroll progress has passed i / number of spans.
 *
 * @param {string}  id        Watcher id.
 * @param {Element} trigger   Block element the positions are measured from.
 * @param {string}  start     "element viewport" start position.
 * @param {string}  end       End position (empty: bottom of the block at the top of the screen).
 * @param {Array}   spans     Span elements in reading order.
 * @param {string}  className Class to add.
 * @return {Object} The scroll watcher.
 */
function wpmozoScrollTextWatch(id, trigger, start, end, spans, className) {
	return window.wpmozoBnaScroll.create({
		id: id,
		trigger: trigger,
		start: start,
		end: end,
		scrub: true,
		onProgress: (progress) => {
			const shown = progress * spans.length;
			spans.forEach((span, i) => span.classList.toggle(className, i < shown));
		}
	});
}
