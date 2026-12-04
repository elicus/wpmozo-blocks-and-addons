/**
 * WPMozo Blocks and Addons - admin settings panel.
 *
 * Human-readable source of panel.min.js (the file that is enqueued).
 * After editing this file, regenerate the minified copy, e.g.:
 *   npx terser includes/admin/assets/js/panel.js -c -m -o includes/admin/assets/js/panel.min.js
 *
 * Depends on jQuery and the localized `WPMozoPanel` object (ajaxurl, ajax_nonce).
 */
jQuery( document ).ready( function ( $ ) {
	/**
	 * Resets the save button of a section to its default "Save" state.
	 *
	 * @param {jQuery} $saveButton The .wpmozo_bna_panel_save_options element(s).
	 * @param {string} defaultText The default button text.
	 */
	function resetSaveButton( $saveButton, defaultText ) {
		$saveButton.removeClass( 'success error' );
		$saveButton.find( '.wpmozo_bna_panel_save_text' ).text( defaultText );
	}

	// Any value change re-enables the save button.
	$( document ).on(
		'change',
		'.wpmozo_bna_panel_section .wpmozo_bna_panel_value',
		function () {
			const $saveButton = $( this )
				.closest( '.wpmozo_bna_panel_section' )
				.find( '.wpmozo_bna_panel_save_options' );
			const defaultText = $saveButton
				.find( '.wpmozo_bna_panel_save_text' )
				.data( 'text' );

			resetSaveButton( $saveButton, defaultText );
		}
	);

	// Toggling a block: keep the hidden active/inactive value lists in sync.
	$( document ).on(
		'click',
		'.wpmozo_bna_panel_checkbox, .wpmozo_toggle_slider',
		function () {
			let $checkbox;

			if ( $( this ).hasClass( 'wpmozo_toggle_slider' ) ) {
				// Clicking the visual slider toggles the checkbox right before it.
				$checkbox = $( this ).prev( '.wpmozo_bna_panel_checkbox' );
				const isChecked = $checkbox.is( ':checked' );
				$checkbox.prop( 'checked', ! isChecked );
			} else {
				$checkbox = $( this );
			}

			const $group = $checkbox.closest(
				'.wpmozo_bna_panel_multiple_checkbox'
			);
			const $saveButton = $checkbox
				.closest( '.wpmozo_bna_panel_section' )
				.find( '.wpmozo_bna_panel_save_options' );
			const defaultText = $saveButton
				.find( '.wpmozo_bna_panel_save_text' )
				.data( 'text' );

			const activeValues = $group
				.find( '.wpmozo_bna_panel_checkbox:checked' )
				.map( function () {
					return $( this ).val();
				} )
				.get();

			const inactiveValues = $group
				.find( '.wpmozo_bna_panel_checkbox' )
				.map( function () {
					if ( ! $( this ).prop( 'disabled' ) ) {
						return $( this ).val();
					}
				} )
				.get()
				.filter( ( value ) => ! activeValues.includes( value ) );

			$group.find( '.wpmozo_active_checkboxes_value' ).val( activeValues );
			$group
				.find( '.wpmozo_inactive_checkboxes_value' )
				.val( inactiveValues );

			resetSaveButton( $saveButton, defaultText );
		}
	);

	// Without the Pro plugin active, Pro-only blocks cannot be toggled.
	$( 'body .wpmozo_bna_panel_wrapper:not(.proactive) .wpmozo_pro' ).each(
		function () {
			$( this ).find( '.wpmozo_bna_panel_checkbox' ).prop( 'disabled', true );
			$( this ).find( '.wpmozo_toggle_slider' ).prop( 'disabled', true );
		}
	);

	// Save the settings of the active section via AJAX.
	$( document ).on( 'click', '.wpmozo_bna_panel_save_options', function ( event ) {
		event.preventDefault();

		const $saveButton = $( this );
		const $section = $saveButton.closest(
			'.wpmozo_bna_panel_active_section'
		);

		// Nothing changed since the last save attempt.
		if (
			$saveButton.hasClass( 'success' ) ||
			$saveButton.hasClass( 'error' )
		) {
			return false;
		}

		$( '.wpmozo_bna_panel_ajax_processor' ).fadeIn( 'slow' );

		const options = [];
		$section.find( '#wpmozo_inactive_blocks' ).each( function () {
			const name = $( this ).attr( 'name' );
			const value = $( this ).val();
			options.push( { name, value } );
		} );

		$.ajax( {
			type: 'POST',
			url: WPMozoPanel.ajaxurl,
			data: {
				action: 'wpmozo_bna_panel_save_settings',
				security: WPMozoPanel.ajax_nonce,
				options,
			},
			success( response ) {
				if ( 'success' !== response ) {
					return;
				}

				// Switch the label to "Saved" once the success icon animation starts.
				$saveButton
					.find( '.wpmozo_bna_panel_save_text' )
					.off( 'animationstart.wpmozo' )
					.one( 'animationstart.wpmozo', function ( animationEvent ) {
						if (
							'addIconSuccess' ===
								animationEvent.originalEvent.animationName &&
							$saveButton.hasClass( 'success' )
						) {
							$( this ).text( 'Saved' );
						}
					} );

				$saveButton.addClass( 'success' );

				setTimeout( function () {
					$( '.wpmozo_bna_panel_ajax_processor' ).fadeOut( 'slow' );
				}, 800 );
			},
			error( error ) {
				// eslint-disable-next-line no-console
				console.error( error );
				// eslint-disable-next-line no-alert
				alert( 'Oops!! Something went wrong!! Try later!' );

				$saveButton.addClass( 'error' );

				setTimeout( function () {
					$( '.wpmozo_bna_panel_ajax_processor' ).fadeOut( 'slow' );
				}, 800 );
			},
		} );
	} );

	/**
	 * Checks or unchecks every block in a group.
	 *
	 * @param {jQuery}  $button The clicked Select all / Deselect all button.
	 * @param {boolean} checked True to select all, false to deselect all.
	 */
	function setAllBlocks( $button, checked ) {
		const $group = $button.closest( '.wpmozo_bna_panel_multiple_checkbox' );
		const $section = $button.closest( '.wpmozo_bna_panel_section' );
		const defaultText = $section
			.find( '.wpmozo_bna_panel_save_text' )
			.data( 'text' );
		resetSaveButton(
			$section.find( '.wpmozo_bna_panel_save_options' ),
			defaultText
		);

		// Pro active: every block. Otherwise: skip Pro-only blocks.
		const scope = $group.closest( '.wpmozo_bna_panel_wrapper.proactive' )
			.length
			? ''
			: '.wpmozo_bna_checkbox_wrapper:not(.wpmozo_pro) ';

		$group
			.find( scope + "input[type='checkbox']" )
			.prop( 'checked', checked );

		const values = $group
			.find(
				scope +
					'.wpmozo_bna_panel_checkbox' +
					( checked ? ':checked' : '' )
			)
			.map( function () {
				return $( this ).val();
			} )
			.get();

		$group
			.find( '.wpmozo_inactive_checkboxes_value.wpmozo_panel_value' )
			.val( checked ? '' : values );
		$group
			.find( '.wpmozo_active_checkboxes_value.wpmozo_panel_value' )
			.val( checked ? values : '' );
	}

	$( document ).on( 'click', '.wpmozo_bna_panel_select_all', function () {
		setAllBlocks( $( this ), true );
	} );

	$( document ).on( 'click', '.wpmozo_bna_panel_deselect_all', function () {
		setAllBlocks( $( this ), false );
	} );

	// Switch between panel tabs.
	$( document ).on( 'click', '.wpmozo_bna_panel_menu_item', function () {
		const $menuItem = $( this );

		if ( $menuItem.hasClass( 'wpmozo_bna_panel_active_menu_item' ) ) {
			return false;
		}

		const $targetSection = $( $menuItem.data( 'href' ) );
		const defaultText = $( '.wpmozo_bna_panel_save_text' ).data( 'text' );

		$( '.wpmozo_bna_panel_menu_item' ).removeClass(
			'wpmozo_bna_panel_active_menu_item'
		);
		$menuItem.addClass( 'wpmozo_bna_panel_active_menu_item' );

		$( '.wpmozo_bna_panel_section' ).removeClass(
			'wpmozo_bna_panel_active_section'
		);
		$targetSection.addClass( 'wpmozo_bna_panel_active_section' );

		resetSaveButton( $( '.wpmozo_bna_panel_save_options' ), defaultText );
	} );
} );
