/**
 * WPMozo scroll helper.
 *
 * Links an animation to the page scroll, can hold (pin) an element in place
 * while the page scrolls past it, and calls back when a block enters or leaves
 * its scroll range. Used by the scroll blocks (Horizontal Scrolling Posts,
 * Wavy Gallery, Scrolling Zoom Gallery, Scroll Stack Cards, Scroll Text).
 *
 * Hand-written and not built: this file is shipped as it is.
 *
 * Public API, on window.wpmozoBnaScroll:
 *   create( options )  Starts watching one block. Returns an instance.
 *   getAll()           All live instances.
 *   getById( id )      The instance created with that id, or undefined.
 *   refreshAll()       Measures every instance again, in page order.
 *   eases.expoOut      The curve used to smooth a scrub.
 *
 * @package WPMozo_Blocks_And_Addons
 * @since   1.9.3
 */
( function ( window ) {
	'use strict';

	const POSITION_WORDS = { top: 0, center: 0.5, bottom: 1 };
	const instances = [];
	let lastWidth = window.innerWidth;
	let resizeTimer = 0;

	/**
	 * Turns a position word, a percentage or a pixel value into pixels of the given size.
	 *
	 * @param {string} value top, center, bottom, "70%", "40px" or "40".
	 * @param {number} size  Element height or viewport height.
	 * @return {number} Pixels.
	 */
	function toPixels( value, size ) {
		value = String( value || '' ).trim();

		if ( undefined !== POSITION_WORDS[ value ] ) {
			return size * POSITION_WORDS[ value ];
		}
		if ( '%' === value.slice( -1 ) ) {
			return ( size * parseFloat( value ) ) / 100;
		}

		return parseFloat( value ) || 0;
	}

	/**
	 * Exponential ease-out: fast start, long gentle end. Smooths a scrub.
	 *
	 * @param {number} progress From 0 to 1.
	 * @return {number} The eased value.
	 */
	function expoOut( progress ) {
		const reversed = 1 - progress;

		return 1 - ( Math.pow( 2, 10 * ( reversed - 1 ) ) * reversed + Math.pow( reversed, 6 ) * progress );
	}

	/**
	 * Gives a DOM element from an element or a jQuery object.
	 *
	 * @param {Element|Object} target Element or jQuery object.
	 * @return {Element|null} The element.
	 */
	function toElement( target ) {
		if ( ! target ) {
			return null;
		}
		if ( target.jquery ) {
			return target[ 0 ] || null;
		}

		return target;
	}

	/**
	 * Sets several inline styles on an element.
	 *
	 * @param {Element} element Element to style.
	 * @param {Object}  styles  Style names and values.
	 */
	function setStyles( element, styles ) {
		Object.keys( styles ).forEach( function ( name ) {
			element.style[ name ] = styles[ name ];
		} );
	}

	/**
	 * Starts watching one block.
	 *
	 * @param {Object}           options
	 * @param {string}           options.id          Optional id, for getById().
	 * @param {Element|Object}   options.trigger     Element the positions are measured from (element or jQuery).
	 * @param {string|Function}  options.start       "element viewport", e.g. "top center" or "0% 80%". Default "top bottom".
	 *                                               Wrap it in clamp(), e.g. "clamp(center center)", to keep it inside the page.
	 * @param {string|Function}  options.end         Same form, or "+=500" for 500 pixels after the start ("+=150%": 1.5 screen heights). Default "bottom top".
	 * @param {boolean|number}   options.scrub       true: the animation follows the scroll exactly.
	 *                                               A number: seconds the animation takes to catch up with the scroll.
	 * @param {Object}           options.animation   Anything with a `progress` property from 0 to 1 (an Anime.js animation or timeline).
	 * @param {Function}         options.onProgress  Called with the animation progress from 0 to 1.
	 * @param {boolean|Element}  options.pin         true holds the trigger in place during the range; an element (or jQuery) holds that element.
	 * @param {boolean}          options.pinSpacing  Adds the length of the range below the held element. Default true, or false when its parent is a flex container.
	 * @param {boolean}          options.measureAtStart Puts the animation back to its start before measuring (for animations that change sizes).
	 * @param {Function}         options.onEnter     Scrolling down past the start.
	 * @param {Function}         options.onLeave     Scrolling down past the end.
	 * @param {Function}         options.onEnterBack Scrolling up past the end.
	 * @param {Function}         options.onLeaveBack Scrolling up past the start.
	 * @param {Function}         options.onUpdate    Called with the instance whenever the scroll progress changes.
	 * @return {Object} The instance.
	 */
	function create( options ) {
		const trigger = toElement( options.trigger );
		const pinElement = true === options.pin ? trigger : toElement( options.pin );
		const smoothSeconds = 'number' === typeof options.scrub ? options.scrub : 0;

		let spacer = null;
		let pinOriginalStyle = null;
		let pinBox = null;
		let pinHoldTop = 0;
		let pinState = '';

		let startScroll = 0;
		let endScroll = 0;
		let progress = 0;
		let state = 'before'; // before, active or after.
		let shownProgress = 0;
		let followFrame = 0;
		let isKilled = false;

		const instance = {
			id: options.id || '',
			trigger: trigger,
			pin: pinElement,
			refresh: refresh,
			kill: kill,
			scroll: function () {
				return window.pageYOffset;
			},
		};

		Object.defineProperty( instance, 'start', { get: () => startScroll } );
		Object.defineProperty( instance, 'end', { get: () => endScroll } );
		Object.defineProperty( instance, 'progress', { get: () => progress } );
		Object.defineProperty( instance, 'isActive', { get: () => 'active' === state } );

		if ( pinElement ) {
			pinOriginalStyle = pinElement.getAttribute( 'style' );
			spacer = document.createElement( 'div' );
			spacer.className = 'wpmozo-bna-pin-spacer';
			pinElement.parentNode.insertBefore( spacer, pinElement );
			spacer.appendChild( pinElement );
		}

		/**
		 * Reads a start or end option.
		 *
		 * @param {string|Function} value    The option.
		 * @param {string}          fallback Used when the option is empty.
		 * @return {string} The position string.
		 */
		function readOption( value, fallback ) {
			if ( 'function' === typeof value ) {
				value = value();
			}

			return String( value || fallback ).trim();
		}

		/**
		 * Turns "element viewport" into a scroll position.
		 *
		 * @param {string} position     The position string.
		 * @param {number} elementTop   Trigger top on the page.
		 * @param {number} elementHeight Trigger height.
		 * @return {number} Scroll position in pixels.
		 */
		function toScroll( position, elementTop, elementHeight ) {
			const parts = position.split( /\s+/ );

			return elementTop + toPixels( parts[ 0 ], elementHeight ) - toPixels( parts[ 1 ] || 'top', window.innerHeight );
		}

		/**
		 * Puts the held element back where it normally sits, so it can be measured.
		 */
		function releasePin() {
			if ( null === pinOriginalStyle ) {
				pinElement.removeAttribute( 'style' );
			} else {
				pinElement.setAttribute( 'style', pinOriginalStyle );
			}
			spacer.style.cssText = '';
			pinState = '';
		}

		/**
		 * Measures the positions again.
		 */
		function measure() {
			if ( pinElement ) {
				releasePin();
			}

			// An animation that changes sizes is measured in its starting state.
			if ( options.measureAtStart ) {
				window.cancelAnimationFrame( followFrame );
				render( 0 );
			}

			const rect = trigger.getBoundingClientRect();
			const elementTop = rect.top + window.pageYOffset;

			// Positions are whole pixels. "clamp(top center)" keeps the start inside the page,
			// so a block near the top starts at 0 instead of above the page.
			const start = readOption( options.start, 'top bottom' );
			const clamped = start.match( /^clamp\((.*)\)$/ );

			startScroll = Math.round( toScroll( clamped ? clamped[ 1 ].trim() : start, elementTop, rect.height ) );
			if ( clamped ) {
				const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
				startScroll = Math.max( 0, Math.min( startScroll, maxScroll ) );
			}

			const end = readOption( options.end, 'bottom top' );
			if ( 0 === end.indexOf( '+=' ) ) {
				// "+=500" is 500 pixels after the start; "+=150%" is 1.5 screen heights.
				endScroll = Math.round( startScroll + toPixels( end.slice( 2 ), window.innerHeight ) );
			} else {
				endScroll = Math.round( toScroll( end, elementTop, rect.height ) );
			}

			if ( pinElement ) {
				measurePin();
			}
		}

		/**
		 * Measures the held element and gives the page room for the hold.
		 */
		function measurePin() {
			const computed = window.getComputedStyle( pinElement );
			const rect = pinElement.getBoundingClientRect();
			const parentDisplay = window.getComputedStyle( spacer.parentNode ).display;
			const distance = Math.max( 0, endScroll - startScroll );
			let addSpace = options.pinSpacing;

			if ( undefined === addSpace ) {
				addSpace = -1 === parentDisplay.indexOf( 'flex' );
			}

			pinBox = {
				top: rect.top + window.pageYOffset,
				left: rect.left,
				width: rect.width,
				height: rect.height,
			};
			pinHoldTop = pinBox.top - startScroll;

			// The spacer keeps the element's place in whole pixels, plus the scroll length when spacing is on.
			setStyles( spacer, {
				position: 'relative',
				boxSizing: 'border-box',
				width: Math.round( pinBox.width ) + 'px',
				height: Math.round( pinBox.height ) + ( addSpace ? distance : 0 ) + 'px',
				margin: computed.margin,
				flex: computed.flex,
				alignSelf: computed.alignSelf,
				order: computed.order,
				gridArea: computed.gridArea,
			} );
		}

		/**
		 * Holds the element, or lets it scroll, for the current scroll position.
		 *
		 * @param {number} scroll Current scroll position.
		 */
		function updatePin( scroll ) {
			let nextState = 'before';
			if ( scroll > endScroll ) {
				nextState = 'after';
			} else if ( scroll >= startScroll ) {
				nextState = 'active';
			}

			if ( nextState === pinState ) {
				return;
			}
			pinState = nextState;

			const size = {
				width: pinBox.width + 'px',
				height: pinBox.height + 'px',
				boxSizing: 'border-box',
				margin: '0',
			};

			if ( 'active' === nextState ) {
				setStyles( pinElement, Object.assign( size, { position: 'fixed', top: pinHoldTop + 'px', left: pinBox.left + 'px' } ) );
			} else if ( 'after' === nextState ) {
				setStyles( pinElement, Object.assign( size, { position: 'absolute', top: Math.max( 0, endScroll - startScroll ) + 'px', left: '0' } ) );
			} else {
				setStyles( pinElement, Object.assign( size, { position: '', top: '', left: '' } ) );
			}
		}

		/**
		 * Sends the animation progress to the animation and the callback.
		 *
		 * @param {number} value From 0 to 1.
		 */
		function render( value ) {
			shownProgress = value;
			if ( options.animation ) {
				options.animation.progress = value;
			}
			if ( options.onProgress ) {
				options.onProgress( value );
			}
		}

		/**
		 * Moves the animation towards the scroll progress over the scrub seconds.
		 *
		 * @param {number} target Progress to reach.
		 */
		function follow( target ) {
			const from = shownProgress;
			const startedAt = window.performance.now();

			window.cancelAnimationFrame( followFrame );

			( function step() {
				const done = Math.min( 1, ( window.performance.now() - startedAt ) / ( smoothSeconds * 1000 ) );

				render( from + ( target - from ) * expoOut( done ) );

				if ( done < 1 ) {
					followFrame = window.requestAnimationFrame( step );
				}
			} )();
		}

		/**
		 * Calls the enter and leave callbacks for a change of state.
		 *
		 * @param {string} from Previous state.
		 * @param {string} to   New state.
		 */
		function callStateCallbacks( from, to ) {
			const call = ( name ) => options[ name ] && options[ name ]( instance );

			if ( 'before' === from ) {
				call( 'onEnter' );
				if ( 'after' === to ) {
					call( 'onLeave' );
				}
			} else if ( 'after' === from ) {
				call( 'onEnterBack' );
				if ( 'before' === to ) {
					call( 'onLeaveBack' );
				}
			} else if ( 'after' === to ) {
				call( 'onLeave' );
			} else {
				call( 'onLeaveBack' );
			}
		}

		/**
		 * Works out the progress for the current scroll position.
		 *
		 * @param {boolean} force Send the progress even when it did not change.
		 */
		function update( force ) {
			if ( isKilled ) {
				return;
			}

			const scroll = window.pageYOffset;
			let nextProgress = scroll >= startScroll ? 1 : 0;

			if ( endScroll > startScroll ) {
				nextProgress = Math.min( 1, Math.max( 0, ( scroll - startScroll ) / ( endScroll - startScroll ) ) );
			}

			// Exactly at the start or the end counts as outside the range.
			let nextState = 'active';
			if ( scroll <= startScroll ) {
				nextState = 'before';
			} else if ( scroll >= endScroll ) {
				nextState = 'after';
			}

			if ( pinElement ) {
				updatePin( scroll );
			}

			const changed = nextProgress !== progress;
			progress = nextProgress;

			if ( nextState !== state ) {
				const previous = state;
				state = nextState;
				callStateCallbacks( previous, nextState );
			}

			if ( changed || force ) {
				if ( smoothSeconds > 0 && ! force ) {
					follow( progress );
				} else {
					window.cancelAnimationFrame( followFrame );
					render( progress );
				}
				if ( changed && options.onUpdate ) {
					options.onUpdate( instance );
				}
			}
		}

		/**
		 * Measures again and updates.
		 */
		function refresh() {
			if ( isKilled ) {
				return;
			}

			// Releasing the pin for a moment changes the page height, and the browser may move the scroll.
			const scroll = window.pageYOffset;
			measure();
			if ( window.pageYOffset !== scroll ) {
				window.scrollTo( window.pageXOffset, scroll );
			}

			update( true );
		}

		/**
		 * Stops watching and puts the held element back.
		 */
		function kill() {
			if ( isKilled ) {
				return;
			}
			isKilled = true;
			window.cancelAnimationFrame( followFrame );

			const index = instances.indexOf( instance );
			if ( -1 !== index ) {
				instances.splice( index, 1 );
			}

			if ( pinElement && spacer.parentNode ) {
				releasePin();
				spacer.parentNode.insertBefore( pinElement, spacer );
				spacer.parentNode.removeChild( spacer );
			}
		}

		instance.update = update;
		instances.push( instance );
		refresh();

		return instance;
	}

	/**
	 * Measures every instance again, top of the page first, so a pin higher up
	 * is counted before the positions of the blocks below it.
	 */
	function refreshAll() {
		const root = document.documentElement;
		const anchor = root.style.overflowAnchor;

		// Stop the browser moving the scroll while the pins are measured.
		root.style.overflowAnchor = 'none';

		instances
			.slice()
			.sort( function ( a, b ) {
				const first = a.pin ? a.pin.parentNode : a.trigger;
				const second = b.pin ? b.pin.parentNode : b.trigger;

				// eslint-disable-next-line no-bitwise
				return first.compareDocumentPosition( second ) & window.Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
			} )
			.forEach( function ( instance ) {
				instance.refresh();
			} );

		root.style.overflowAnchor = anchor;
	}

	let lastScroll = window.pageYOffset;

	window.addEventListener(
		'scroll',
		function () {
			// Update top to bottom when scrolling down and bottom to top when scrolling up,
			// so a block left behind calls back before the block being entered.
			const ordered = instances.slice().sort( ( a, b ) => a.start - b.start );
			if ( window.pageYOffset < lastScroll ) {
				ordered.reverse();
			}
			lastScroll = window.pageYOffset;

			ordered.forEach( function ( instance ) {
				instance.update();
			} );
		},
		{ passive: true }
	);

	window.addEventListener( 'resize', function () {
		// On touch screens the address bar changes only the height: no new measure needed.
		const isTouch = 'ontouchstart' in window || window.navigator.maxTouchPoints > 0;
		if ( isTouch && window.innerWidth === lastWidth ) {
			return;
		}
		lastWidth = window.innerWidth;

		clearTimeout( resizeTimer );
		resizeTimer = setTimeout( refreshAll, 200 );
	} );

	window.addEventListener( 'load', refreshAll );

	window.wpmozoBnaScroll = {
		create: create,
		getAll: function () {
			return instances.slice();
		},
		getById: function ( id ) {
			return instances.find( function ( instance ) {
				return id && instance.id === id;
			} );
		},
		refreshAll: refreshAll,
		eases: { expoOut: expoOut },
	};
} )( window );
