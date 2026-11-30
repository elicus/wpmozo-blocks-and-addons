/**
 * WPMozo Blocks and Addons: one-click install and activation of WPMozo Starter, using
 * WordPress core's own "updates" script. Without JavaScript the button is a
 * plain link to the core installer, so nothing depends on this file.
 */
( function () {
	const S = window.wpmozoBnaStarter;
	if ( ! S ) {
		return;
	}

	function activate( btn ) {
		btn.textContent = S.i18n.activating;
		fetch( S.activateUrl, { credentials: 'same-origin' } )
			.then( function () {
				window.location.href = S.screenUrl;
			} )
			.catch( function () {
				window.location.href = S.activateUrl;
			} );
	}

	document.addEventListener( 'click', function ( e ) {
		const btn = e.target.closest( '.wpmozo-bna-starter-button[data-starter-action]' );
		if ( btn ) {
			e.preventDefault();
			if ( btn.getAttribute( 'aria-disabled' ) === 'true' ) {
				return;
			}
			btn.setAttribute( 'aria-disabled', 'true' );

			if ( btn.dataset.starterAction === 'activate' ) {
				activate( btn );
				return;
			}
			btn.textContent = S.i18n.installing;
			if ( ! window.wp || ! window.wp.updates ) {
				window.location.href = btn.href;
				return;
			}
			window.wp.updates.installPlugin( {
				slug: S.slug,
				success: function () {
					activate( btn );
				},
				error: function () {
					btn.removeAttribute( 'aria-disabled' );
					btn.textContent = S.i18n.install;
					const msg = document.createElement( 'p' );
					msg.className = 'description';
					msg.textContent = S.i18n.failed;
					btn.parentNode.appendChild( msg );
				},
			} );
			return;
		}

	} );
}() );
