import $ from 'jquery';

// Wait for the DOM: magnify.min.js is printed in the footer, after this file.
$( function () {
	if ( 'function' !== typeof $.fn.magnify ) {
		return;
	}

	$( '.wpmozo-bna-image-magnifier-wrapper' ).each( function () {
		const speed = $( this ).closest( '.wpmozo-bna-image-magnifier' ).data( 'speed' ),
			src = $( this ).closest( '.wpmozo-bna-image-magnifier' ).data( 'src' );

		$( this ).find( '.zoom' ).magnify( {
			speed: speed,
			src: src,
		} );
	} );
} );
