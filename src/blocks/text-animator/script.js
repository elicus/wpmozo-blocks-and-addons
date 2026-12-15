import $ from 'jquery';
function resetAnimation(animatedBlock) {
    // Clear interval
    let intervalId = animatedBlock.data('interval-id');
    if (intervalId) {
        clearInterval(intervalId);
        animatedBlock.removeData('interval-id');
    }

    animatedBlock.stop(true, true);

    animatedBlock.removeClass(
        'wpmozo-wipeIn wpmozo-wipeOut wpmozo-zoomIn wpmozo-zoomOut ' +
        'wpmozo-bounceIn wpmozo-bounceOut wpmozo-flipUpFirst wpmozo-flipUpSecond ' +
        'wpmozo-slideIn wpmozo-slideOut wpmozo-fadeIn wpmozo-fadeOut ' +
        'wpmozo_animation_stop wpmozo_animation_paused'
    );

    // Force a reflow so the animation classes can start again.
    if ( animatedBlock[0] ) {
        animatedBlock[0].offsetHeight;
    }
}

jQuery( document ).ready( function($) {
		$( document ).find( '.wp-block-wpmozo-text-animator' ).each( function() {
			initWPMozoTextAnimator( $( this ) );
		} );

		// On change on props, update the slider again.
		window.addEventListener( 'WPMozoTextAnimatorPropsChanged', (e) => {


			if ( '' !== e?.detail?.clientId && $( '#block-' + e.detail.clientId ).length > 0 ) {
				initWPMozoTextAnimator( $( '#block-' + e.detail.clientId ) );

			}
		} );
} );

// Init block, text animator.
function initWPMozoTextAnimator( $thisObj ) {
	let animatedBlock = $thisObj.find( '.animated_text' );
	let words         = [];

	// In the editor the block can be in the page before its text is rendered.
	if ( 0 === animatedBlock.length ) {
		return;
	}

	// Reset any previous intervals/animations.
	resetAnimation(animatedBlock);


	if ( '' !== animatedBlock.attr('data-text') && undefined !== animatedBlock.attr('data-text') ) {
		words = animatedBlock.attr('data-text').toString().split("|").map(function(e){return e.trim();});
	}

	if ( words.length > 0 ) {
		if ( $thisObj.find('.wpmozo-fade').length > 0 ) {
			wpmozoFadeEffect( animatedBlock, words );
		}
		if ( $thisObj.find('.wpmozo-flip').length > 0 ) {
			wpmozoFlipEffect( animatedBlock, words );
		}
		if ( $thisObj.find('.wpmozo-typing').length > 0 ) {
			wpmozoTypingEffect( animatedBlock, words );
		}
		if ( $thisObj.find('.wpmozo-slide').length > 0 ) {
			wpmozoSlideEffect( animatedBlock, words );
		}
		if ( $thisObj.find('.wpmozo-zoom').length > 0 ) {
			wpmozoZoomEffect( animatedBlock, words );
		}
		if ( $thisObj.find('.wpmozo-bounce').length > 0 ) {
			wpmozoBounceEffect( animatedBlock, words );
		}
		if ( $thisObj.find('.wpmozo-wipe').length > 0 ) {
			wpmozoWipeEffect( animatedBlock, words );
		}
		if ( $thisObj.find('.wpmozo-wave').length > 0 ) {
			wpmozoWaveEffect( animatedBlock, words );
		}
		if ( 'true' === animatedBlock.attr( 'data-stop-animation-on-hover' ) ) {
			$thisObj.find( '.animated_text_wrapper' ).on( 'mouseenter mouseleave', function(e) {
				if ( e.type === 'mouseenter' ) {
					animatedBlock.addClass( 'wpmozo_animation_paused' );
				}
				if ( e.type === 'mouseleave' ) {
					animatedBlock.removeClass( 'wpmozo_animation_paused' );
				}
			} );
		}
	}
}

function wpmozoTypingEffect( animatedBlock, words ) {
	let intervalId        = animatedBlock.attr('data-interval-id') ? parseInt( animatedBlock.attr('data-interval-id') ) : 0;
	let waitTime          = animatedBlock.attr('data-wait-time') ? parseInt( animatedBlock.attr('data-wait-time') ) : 1000;
	let typingTime        = animatedBlock.attr('data-typing-time') ? parseInt( animatedBlock.attr('data-typing-time') ) : 800;
	let erasingTime       = animatedBlock.attr('data-erasing-time') ? parseInt( animatedBlock.attr('data-erasing-time') ) : 300;
	let animateOnlyOnce   = 'true' === animatedBlock.attr('data-animate-only-once') ? true : 'off';
	let currentIntervalId = 0;
	let charIndex         = 0;
	let i                 = 0;

	if ( intervalId !== 0 ) {
		clearInterval( intervalId );
		animatedBlock.removeClass( 'wpmozo-wipeIn wpmozo-wipeOut wpmozo-zoomIn wpmozo-zoomOut wpmozo-bounceIn wpmozo-bounceOut wpmozo-flipUpFirst wpmozo-flipUpSecond wpmozo-slideIn wpmozo-slideOut wpmozo-fadeIn wpmozo-fadeOut' );
	}

	let type = function() {
		if ( animatedBlock.hasClass( 'wpmozo_animation_paused' ) ) {
			return false;
		}
		if ( ! animatedBlock.parents( '.animated_text_wrapper' ).hasClass( 'wpmozo-typing' ) ) {
			clearInterval( currentIntervalId );
			return false;
		}

		// Get substring with 1 characater added
		let text = words[i].substring( 0, charIndex + 1 );
		animatedBlock.text(text);
		charIndex++;

		if ( text === words[i] ) {
			clearInterval( currentIntervalId );
			setTimeout( function() {
				currentIntervalId = setInterval( erase, erasingTime );
			}, waitTime );
		}
	}

	let erase = function() {
		if ( animatedBlock.hasClass( 'wpmozo_animation_paused' ) ) {
			return false;
		}
		if ( ! animatedBlock.parents( '.animated_text_wrapper' ).hasClass( 'wpmozo-typing' ) ) {
			clearInterval( currentIntervalId );
			return false;
		}

		// Stop the animation, on animate only once. also do not clear the last text.
		if ( i === ( words.length - 1 ) && true === animateOnlyOnce ) {
			clearInterval( currentIntervalId );
			animatedBlock.addClass( 'wpmozo_animation_stop' );
			return;
		}

		let text = words[i].substring( 0, charIndex - 1 );
		animatedBlock.text(text);
		charIndex--;

		if ( text === '' ) {
			clearInterval( currentIntervalId );
			if ( i === ( words.length - 1 ) ) {
				i = 0;
			} else {
				i++;
			}

			charIndex = 0;
			setTimeout( function() {
				currentIntervalId = setInterval( type, typingTime );
			}, 0 );
		}
	}

	currentIntervalId = setInterval( type, typingTime );
	animatedBlock.data( 'interval-id', currentIntervalId );
}

function wpmozoWaveEffect( animatedBlock, words ) {
	let intervalId        = animatedBlock.attr('data-interval-id') ? parseInt( animatedBlock.attr('data-interval-id') ) : 0;
	let waitTime          = animatedBlock.attr('data-wait-time') ? parseInt( animatedBlock.attr('data-wait-time') ) : 800;
	let animationTime     = animatedBlock.attr('data-animation-time') ? parseInt( animatedBlock.attr('data-animation-time') ) : 300;
	let animateOnlyOnce   = 'true' === animatedBlock.attr('data-animate-only-once') ? true : 'off';
	let currentIntervalId = 0;
	let i                 = 0;

	if ( intervalId !== 0 ) {
		clearInterval( intervalId );
		animatedBlock.removeClass( 'wpmozo-wipeIn wpmozo-wipeOut wpmozo-zoomIn wpmozo-zoomOut wpmozo-bounceIn wpmozo-bounceOut wpmozo-flipUpFirst wpmozo-flipUpSecond wpmozo-slideIn wpmozo-slideOut wpmozo-fadeIn wpmozo-fadeOut' );
	}

	let splitWords = [];

	let splitLetters = function(word) {
		let letters = [];
		for ( let j = 0; j < word.length; j++) {
			let char = ' ' === word.charAt(j) ? '&nbsp;' : word.charAt(j);
			let letter = jQuery('<span class="wpmozo-wave-letter">'+char+'</span>');
			letters.push(letter);
		}
		splitWords.push(letters);
	}

	for ( let j = 0; j < words.length; j++) {
		splitLetters(words[j]);
	}

	animatedBlock.html(splitWords[0]);

	let animateLetterOut = function( cw, i ) {
		let animation = parseInt(animationTime/cw.length);
		setTimeout(function() {
			cw[i].removeClass('behind');
			cw[i].removeClass('in');
			cw[i].addClass('out');
		}, i*animation );
	}

	let animateLetterIn = function( nw, i ) {
		let animation = parseInt(animationTime/nw.length);
		setTimeout(function() {
			nw[i].removeClass('out');
			nw[i].removeClass('behind');
			nw[i].addClass('in');
		}, i*animation);
	}

	let changeWord = function() {
		if ( animatedBlock.hasClass( 'wpmozo_animation_paused' ) ) {
			return false;
		}

		// Stop the animation, on animate only once. also do not clear the last text.
		if ( splitWords.length === ( i + 1 ) && true === animateOnlyOnce ) {
			clearInterval(currentIntervalId);
			animatedBlock.addClass( 'wpmozo_animation_stop' );
			return;
		}

		let cw = splitWords[i];
		let nw = splitWords.length === ( i + 1 ) ? splitWords[0] : splitWords[i+1];

		for ( let j = 0; j < cw.length; j++) {
			animateLetterOut(cw, j);
		}

		setTimeout( function() {
			animatedBlock.html(nw);
			for ( let j = 0; j < nw.length; j++) {
				nw[j].removeClass('out');
				nw[j].addClass('behind');
				animateLetterIn(nw, j);
			}
		}, animationTime);

		i = splitWords.length === ( i + 1 ) ? 0 : i + 1;
	}

	currentIntervalId = setInterval( changeWord, waitTime );
	animatedBlock.data( 'interval-id', currentIntervalId );
}

function wpmozoBounceEffect( animatedBlock, words ) {
	let intervalId        = animatedBlock.attr('data-interval-id') ? parseInt( animatedBlock.attr('data-interval-id') ) : 0;
	let waitTime          = animatedBlock.attr('data-wait-time') ? parseInt( animatedBlock.attr('data-wait-time') ) : 800;
	let animationTime     = animatedBlock.attr('data-animation-time') ? parseInt( animatedBlock.attr('data-animation-time') ) : 300;
	let animateOnlyOnce   = 'true' === animatedBlock.attr('data-animate-only-once') ? true : 'off';
	let currentIntervalId = 0;
	let i                 = 0;
	animatedBlock.html( words[0] );

	if ( intervalId !== 0 ) {
		clearInterval( intervalId );
		animatedBlock.removeClass( 'wpmozo-wipeIn wpmozo-wipeOut wpmozo-zoomIn wpmozo-zoomOut wpmozo-bounceIn wpmozo-bounceOut wpmozo-flipUpFirst wpmozo-flipUpSecond wpmozo-slideIn wpmozo-slideOut wpmozo-fadeIn wpmozo-fadeOut' );
	}

	let bounce = function(){
		if ( animatedBlock.hasClass( 'wpmozo_animation_paused' ) ) {
			return false;
		}

		// Stop the animation, on animate only once. also do not clear the last text.
		if ( words.length === ( parseInt(i) + 1 ) && true === animateOnlyOnce ) {
			clearInterval(currentIntervalId);
			animatedBlock.addClass( 'wpmozo_animation_stop' );
			return;
		}

		if ( words.length === ( parseInt(i) + 1 ) ) {
			i = 0;
		} else {
			i = i + 1;
		}

		animatedBlock.removeClass( 'wpmozo-bounceIn' );
		animatedBlock.addClass( 'wpmozo-bounceOut' );
		setTimeout(function(){
			animatedBlock.fadeIn( '100', 'swing', function() {
				animatedBlock.removeClass( 'wpmozo-bounceOut' );
				animatedBlock.addClass( 'wpmozo-bounceIn' );
				animatedBlock.html( words[i] );
			});
		}, animationTime);
	};

	currentIntervalId = setInterval( bounce, waitTime );
	animatedBlock.data( 'interval-id', currentIntervalId );
}

function wpmozoZoomEffect( animatedBlock, words ) {
	let intervalId        = animatedBlock.attr('data-interval-id') ? parseInt( animatedBlock.attr('data-interval-id') ) : 0;
	let waitTime          = animatedBlock.attr('data-wait-time') ? parseInt( animatedBlock.attr('data-wait-time') ) : 800;
	let animationTime     = animatedBlock.attr('data-animation-time') ? parseInt( animatedBlock.attr('data-animation-time') ) : 300;
	let animateOnlyOnce   = 'true' === animatedBlock.attr('data-animate-only-once') ? true : 'off';
	let currentIntervalId = 0;
	let i                 = 0;
	animatedBlock.html( words[0] );

	if ( intervalId !== 0 ) {
		clearInterval( intervalId );
		animatedBlock.removeClass( 'wpmozo-wipeIn wpmozo-wipeOut wpmozo-zoomIn wpmozo-zoomOut wpmozo-bounceIn wpmozo-bounceOut wpmozo-flipUpFirst wpmozo-flipUpSecond wpmozo-slideIn wpmozo-slideOut wpmozo-fadeIn wpmozo-fadeOut' );
	}

	let zoom = function(){
		if ( animatedBlock.hasClass( 'wpmozo_animation_paused' ) ) {
			return false;
		}

		// Stop the animation, on animate only once. also do not clear the last text.
		if ( words.length === ( parseInt(i) + 1 ) && true === animateOnlyOnce ) {
			clearInterval(currentIntervalId);
			animatedBlock.addClass( 'wpmozo_animation_stop' );
			return;
		}

		if ( words.length === ( parseInt(i) + 1 ) ) {
			i = 0;
		} else {
			i = i + 1;
		}

		animatedBlock.removeClass( 'wpmozo-zoomIn' );
		animatedBlock.addClass( 'wpmozo-zoomOut' );
		setTimeout( function() {
			animatedBlock.fadeIn('100', 'swing', function() {
				animatedBlock.removeClass( 'wpmozo-zoomOut' );
				animatedBlock.addClass( 'wpmozo-zoomIn' );
				animatedBlock.html( words[i] );
			} );
		}, animationTime );
	};

	currentIntervalId = setInterval( zoom, waitTime );
	animatedBlock.data( 'interval-id', currentIntervalId );
}

function wpmozoSlideEffect( animatedBlock, words ) {
	let intervalId        = animatedBlock.attr('data-interval-id') ? parseInt( animatedBlock.attr('data-interval-id') ) : 0;
	let waitTime          = animatedBlock.attr('data-wait-time') ? parseInt( animatedBlock.attr('data-wait-time') ) : 800;
	let animationTime     = animatedBlock.attr('data-animation-time') ? parseInt( animatedBlock.attr('data-animation-time') ) : 300;
	let animateOnlyOnce   = 'true' === animatedBlock.attr('data-animate-only-once') ? true : 'off';
	let currentIntervalId = 0;
	let i                 = 0;

	if ( intervalId !== 0 ) {
		clearInterval( intervalId );
		animatedBlock.removeClass( 'wpmozo-wipeIn wpmozo-wipeOut wpmozo-zoomIn wpmozo-zoomOut wpmozo-bounceIn wpmozo-bounceOut wpmozo-flipUpFirst wpmozo-flipUpSecond wpmozo-slideIn wpmozo-slideOut wpmozo-fadeIn wpmozo-fadeOut' );
	}

	let slide = function() {
		if ( animatedBlock.hasClass( 'wpmozo_animation_paused' ) ) {
			return false;
		}

		// Stop the animation, on animate only once. also do not clear the last text.
		if ( words.length === ( parseInt(i) + 1 ) && true === animateOnlyOnce ) {
			clearInterval(currentIntervalId);
			animatedBlock.addClass( 'wpmozo_animation_stop' );
			return;
		}

		if ( words.length === ( parseInt(i) + 1 ) )  {
			i = 0;
		} else {
			i = i + 1;
		}

		animatedBlock.removeClass( 'wpmozo-slideIn' );
		animatedBlock.addClass( 'wpmozo-slideOut' );
		setTimeout( function() {
			animatedBlock.fadeIn( '100', 'swing', function() {
				animatedBlock.removeClass( 'wpmozo-slideOut' );
				animatedBlock.addClass( 'wpmozo-slideIn' );
				animatedBlock.html( words[i] );
			} );
		}, animationTime );
	};

	currentIntervalId = setInterval( slide, waitTime );
	animatedBlock.data( 'interval-id', currentIntervalId );
}

function wpmozoFlipEffect( animatedBlock, words ) {
	let intervalId        = animatedBlock.attr('data-interval-id') ? parseInt( animatedBlock.attr('data-interval-id') ) : 0;
	let waitTime          = animatedBlock.attr('data-wait-time') ? parseInt( animatedBlock.attr('data-wait-time') ) : 500;
	let animationTime     = animatedBlock.attr('data-animation-time') ? parseInt( animatedBlock.attr('data-animation-time') ) : 1500;
	let animateOnlyOnce   = 'true' === animatedBlock.attr('data-animate-only-once') ? true : 'off';
	let currentIntervalId = 0;
	let i                 = 0;
	animatedBlock.html( words[0] );

	if ( intervalId !== 0 ) {
		clearInterval( intervalId );
		animatedBlock.removeClass( 'wpmozo-wipeIn wpmozo-wipeOut wpmozo-zoomIn wpmozo-zoomOut wpmozo-bounceIn wpmozo-bounceOut wpmozo-flipUpFirst wpmozo-flipUpSecond wpmozo-slideIn wpmozo-slideOut wpmozo-fadeIn wpmozo-fadeOut' );
	}

	let flip = function(){
		if ( animatedBlock.hasClass( 'wpmozo_animation_paused' ) ) {
			return false;
		}

		// Stop the animation, on animate only once. also do not clear the last text.
		if ( words.length === ( parseInt(i) + 1 ) && true === animateOnlyOnce ) {
			clearInterval(currentIntervalId);
			animatedBlock.addClass( 'wpmozo_animation_stop' );
			return;
		}

		if ( words.length === ( parseInt(i) + 1 ) )  {
			i = 0;
		} else {
			i = i + 1;
		}

		animatedBlock.removeClass( 'wpmozo-flipUpSecond' );
		animatedBlock.addClass( 'wpmozo-flipUpFirst' );
		setTimeout( function() {
			animatedBlock.fadeIn( '100', 'swing', function() {
				animatedBlock.removeClass( 'wpmozo-flipUpFirst' );
				animatedBlock.addClass( 'wpmozo-flipUpSecond' );
				animatedBlock.html( words[i] );
			} );
		}, animationTime );
	};

	currentIntervalId = setInterval( flip, waitTime );
	animatedBlock.data( 'interval-id', currentIntervalId );
}

function wpmozoFadeEffect( animatedBlock, words ) {
	let intervalId        = animatedBlock.attr('data-interval-id') ? parseInt( animatedBlock.attr('data-interval-id') ) : 0;
	let waitTime          = animatedBlock.attr('data-wait-time') ? parseInt( animatedBlock.attr('data-wait-time') ) : 500;
	let animationTime     = animatedBlock.attr('data-animation-time') ? parseInt( animatedBlock.attr('data-animation-time') ) : 1500;
	let animateOnlyOnce   = 'true' === animatedBlock.attr('data-animate-only-once') ? true : 'off';
	let currentIntervalId = 0;
	let i                 = 0;
	animatedBlock.html( words[0] );

	if ( intervalId !== 0 ) {
		clearInterval( intervalId );
		animatedBlock.removeClass( 'wpmozo-wipeIn wpmozo-wipeOut wpmozo-zoomIn wpmozo-zoomOut wpmozo-bounceIn wpmozo-bounceOut wpmozo-flipUpFirst wpmozo-flipUpSecond wpmozo-slideIn wpmozo-slideOut wpmozo-fadeIn wpmozo-fadeOut' );
	}

	let fade = function(){
		if ( animatedBlock.hasClass( 'wpmozo_animation_paused' ) ) {
			return false;
		}

		// Stop the animation, on animate only once. also do not clear the last text.
		if ( words.length === ( parseInt(i) + 1 ) && true === animateOnlyOnce ) {
			clearInterval(currentIntervalId);
			animatedBlock.addClass( 'wpmozo_animation_stop' );
			return;
		}

		
		if ( words.length === ( parseInt(i) + 1 ) )  {
			i = 0;
		} else {
			i++;
		}
		animatedBlock.removeClass( 'wpmozo-fadeIn' );
		animatedBlock.addClass( 'wpmozo-fadeOut' );
		setTimeout( function() {
			animatedBlock.fadeIn( '100', 'swing', function() {
				animatedBlock.removeClass( 'wpmozo-fadeOut' );
				animatedBlock.addClass( 'wpmozo-fadeIn' );
				animatedBlock.html( words[i] );
			} );
		}, animationTime );
	};
	currentIntervalId = setInterval( fade, waitTime );
	animatedBlock.data( 'interval-id', currentIntervalId );
}

function wpmozoWipeEffect( animatedBlock, words ) {
	let intervalId        = animatedBlock.attr('data-interval-id') ? parseInt( animatedBlock.attr('data-interval-id') ) : 0;
	let waitTime          = animatedBlock.attr('data-wait-time') ? parseInt( animatedBlock.attr('data-wait-time') ) : 800;
	let animationTime     = animatedBlock.attr('data-animation-time') ? parseInt( animatedBlock.attr('data-animation-time') ) : 300;
	let animateOnlyOnce   = 'true' === animatedBlock.attr('data-animate-only-once') ? true : 'off';
	let currentIntervalId = 0;
	let i                 = 0;
	animatedBlock.html( words[0] );

	if ( intervalId !== 0 ) {
		clearInterval( intervalId );
		animatedBlock.removeClass( 'wpmozo-wipeIn wpmozo-wipeOut wpmozo-zoomIn wpmozo-zoomOut wpmozo-bounceIn wpmozo-bounceOut wpmozo-flipUpFirst wpmozo-flipUpSecond wpmozo-slideIn wpmozo-slideOut wpmozo-fadeIn wpmozo-fadeOut' );
	}

	let wipe = function(){
		if ( animatedBlock.hasClass( 'wpmozo_animation_paused' ) ) {
			return false;
		}

		// Stop the animation, on animate only once. also do not clear the last text.
		if ( words.length === ( parseInt(i) + 1 ) && true === animateOnlyOnce ) {
			clearInterval(currentIntervalId);
			animatedBlock.addClass( 'wpmozo_animation_stop' );
			return;
		}

		if ( words.length === ( parseInt(i) + 1 ) )  {
			i = 0;
		} else {
			i = i + 1;
		}

		animatedBlock.removeClass( 'wpmozo-wipeIn' );
		animatedBlock.addClass( 'wpmozo-wipeOut' );
		setTimeout( function() {
			animatedBlock.fadeIn( '100', 'swing', function() {
				animatedBlock.removeClass( 'wpmozo-wipeOut' );
				animatedBlock.addClass( 'wpmozo-wipeIn' );
				animatedBlock.html( words[i] );
			} );
		}, animationTime);
	};

	currentIntervalId = setInterval( wipe, waitTime );
	animatedBlock.data( 'interval-id', currentIntervalId );
}
