/**
 * Review and email notice (see includes/admin/class-mozo-bna-feedback-notice.php).
 *
 * @package WPMozo_Blocks_And_Addons
 */
( function () {
	'use strict';

	var config = window.wpmozoBnaFeedbackNotice;
	var notice = document.querySelector( '.wpmozo-bna-feedback-notice' );

	if ( ! config || ! notice ) {
		return;
	}

	/**
	 * POST to admin-ajax.
	 *
	 * @param {string} action AJAX action.
	 * @param {Object} data   Extra fields.
	 * @return {Promise<Object>} Parsed JSON response.
	 */
	function post( action, data ) {
		var body = new window.FormData();
		body.append( 'action', action );
		body.append( 'nonce', config.nonce );
		Object.keys( data ).forEach( function ( key ) {
			body.append( key, data[ key ] );
		} );

		return window
			.fetch( config.ajaxUrl, {
				method: 'POST',
				credentials: 'same-origin',
				body: body,
			} )
			.then( function ( response ) {
				return response.json();
			} );
	}

	function dismiss( type ) {
		return post( config.dismissAction, { type: type } ).catch( function () {} );
	}

	notice.addEventListener( 'click', function ( event ) {
		var target = event.target;

		// Our "Maybe later" / "I already did" / "Don't ask again" buttons.
		var button = target.closest( '[data-wpmozo-bna-dismiss]' );
		if ( button ) {
			event.preventDefault();
			dismiss( button.getAttribute( 'data-wpmozo-bna-dismiss' ) );
			notice.parentNode.removeChild( notice );
			return;
		}

		// The notice's own X (added by WordPress): same as "Maybe later".
		if ( target.closest( '.notice-dismiss' ) ) {
			dismiss( 'later' );
		}
	} );

	var form = notice.querySelector( '.wpmozo-bna-feedback-form' );
	if ( ! form ) {
		return;
	}

	var field = form.querySelector( 'input[name="email"]' );
	var submit = form.querySelector( 'button[type="submit"]' );
	var error = form.querySelector( '.wpmozo-bna-feedback-error' );

	function showError( message ) {
		error.textContent = message;
		error.hidden = false;
	}

	form.addEventListener( 'submit', function ( event ) {
		event.preventDefault();
		error.hidden = true;

		var email = field.value.trim();
		if ( ! email || ! field.checkValidity() ) {
			showError( config.invalidEmail );
			field.focus();
			return;
		}

		submit.disabled = true;

		post( config.subscribeAction, { email: email } )
			.then( function ( result ) {
				if ( result && result.success ) {
					var wrap = notice.querySelector( '.wpmozo-bna-feedback-email' );
					var done = document.createElement( 'p' );
					done.setAttribute( 'role', 'status' );
					done.textContent = config.done;
					wrap.parentNode.replaceChild( done, wrap );
					return;
				}

				var invalid = result && result.data && 'invalid_email' === result.data.code;
				showError( invalid ? config.invalidEmail : config.error );
				submit.disabled = false;
			} )
			.catch( function () {
				showError( config.error );
				submit.disabled = false;
			} );
	} );
} )();
