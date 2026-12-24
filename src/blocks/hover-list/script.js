import $ from 'jquery';
/* global anime */
$( document ).ready( function($) {

	// On change on props, update the slider again.
	window.addEventListener( 'WPMozoHoverListPropsChanged', () => {
		$( '.wp-block-wpmozo-hover-list' ).each( function() {
			wpmozo_bna_init_hover_list( $( this ) );
		} );
	} );

    $( '.wp-block-wpmozo-hover-list' ).each(function () {
		wpmozo_bna_init_hover_list( $( this ) )
	} );
} ); // Over Document ready.

// Init hover list.
function wpmozo_bna_init_hover_list( thisObj ) {
	let $cursor = thisObj.find( '.wpmozo-bna-hover-list-cursor' ).eq(0);

	// Set the background hover effect.
	thisObj.find( '.wp-block-wpmozo-hover-list-item' ).each( function() {
		let imageUrl = $( this ).find( '.wpmozo-bna-hover-list-item-wrapper' ).attr( 'data-image' );
		$( this ).on( 'mouseenter mouseleave', function () {
			$cursor.css( 'background-image', 'url(' + imageUrl + ')' );
		} );
	} );

	// Small screens: the image stays in the middle of the screen instead of following the mouse.
	// Adjust 768 to your breakpoint.
	const centerOnSmallScreens = window.innerWidth <= 767;

	let $overlays = thisObj.find( '.wpmozo-bna-hover-list-item-inner' );
	$overlays.on( 'mousemove', function (e) {
		wpmozo_bna_hover_list_fade( $cursor[0], true );
		if ( centerOnSmallScreens ) {
			wpmozo_bna_hover_list_move( $cursor[0], '50%', '50%' );
		} else {
			wpmozo_bna_hover_list_move( $cursor[0], e.clientX + 'px', e.clientY + 'px' );
		}
	} );

	$overlays.on( 'mouseout', function () {
		wpmozo_bna_hover_list_fade( $cursor[0], false );
	} );
}

// Show or hide the cursor image: scale and fade, hidden once fully faded out.
function wpmozo_bna_hover_list_fade( cursor, show ) {
	if ( ! cursor ) {
		return;
	}
	wpmozo_bna_hover_list_read_transform( cursor );

	anime.animate( cursor, {
		scale: show ? 1 : 0.1,
		opacity: show ? 1 : 0,
		duration: 300,
		ease: 'outQuad',
		onUpdate: () => {
			cursor.style.visibility = 0 === parseFloat( cursor.style.opacity ) ? 'hidden' : 'inherit';
		},
	} );
}

// Move the cursor image to a position (px from the mouse, or 50% on small screens).
function wpmozo_bna_hover_list_move( cursor, left, top ) {
	if ( ! cursor ) {
		return;
	}

	// For a % target, start from the current position in % of the screen (the cursor is fixed),
	// so top is measured against the screen height and left against its width.
	if ( '%' === String( left ).slice( -1 ) ) {
		const style = window.getComputedStyle( cursor );
		left = [ ( parseFloat( style.left ) / window.innerWidth ) * 100 + '%', left ];
		top = [ ( parseFloat( style.top ) / window.innerHeight ) * 100 + '%', top ];
	}

	// No delay: each mouse move replaces the previous animation, so a delay would
	// restart on every move and the image would only follow once the mouse stops.
	anime.animate( cursor, {
		left: left,
		top: top,
		duration: 500,
		ease: 'outQuad',
	} );
}

// The first time, take the scale and offset from the cursor's CSS transform, so it does not jump.
function wpmozo_bna_hover_list_read_transform( cursor ) {
	if ( cursor.wpmozoBnaTransformRead ) {
		return;
	}
	cursor.wpmozoBnaTransformRead = true;

	const matrix = new DOMMatrix( window.getComputedStyle( cursor ).transform );
	anime.utils.set( cursor, { x: matrix.e, y: matrix.f, scale: matrix.a } );
}
