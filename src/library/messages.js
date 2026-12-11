/**
 * User-facing text for availability reasons and import problems.
 */
import { __, sprintf } from '@wordpress/i18n';
import { getBlockType } from '@wordpress/blocks';

const blockTitle = ( name ) => getBlockType( name )?.title || name;

/**
 * Split "code:detail" (the detail may itself contain colons).
 *
 * @param {string} value Reason or problem string.
 * @return {Array} [ code, detail ].
 */
const splitCode = ( value ) => {
	const index = value.indexOf( ':' );
	return index < 0
		? [ value, '' ]
		: [ value.slice( 0, index ), value.slice( index + 1 ) ];
};

/**
 * "Update it" or "ask your administrator", for a plugin the user may not be able to update.
 *
 * @param {string} message Sentence naming what is needed.
 * @param {boolean} canUpdate Whether the user can update plugins.
 * @return {string} Message.
 */
const withUpdateAdvice = ( message, canUpdate ) =>
	message +
	' ' +
	( canUpdate
		? __(
				'<a>Update it</a> to use this pattern.',
				'wpmozo-blocks-and-addons'
		  )
		: __(
				'Ask your administrator to update it.',
				'wpmozo-blocks-and-addons'
		  ) );

/**
 * Message for one availability reason code, as plain text.
 *
 * @param {string}  reason Reason code (rest-api.md).
 * @param {boolean} manage Whether the user can manage the licence.
 * @param {Object}  links  Catalog context links (`updates`, `plugins`, `settings`, `pro_upgrade`); a link is
 *                         present only when the user can use it.
 * @return {string} Message.
 */
export function reasonMessage( reason, manage = false, links = {} ) {
	return reasonMarkup( reason, manage, links ).replace( /<\/?a>/g, '' );
}

/**
 * Message for one availability reason code, where the words that name the action reasonAction()
 * links to are wrapped in <a></a>, for createInterpolateElement(). Only some messages have them.
 *
 * @param {string}  reason Reason code (rest-api.md).
 * @param {boolean} manage Whether the user can manage the licence.
 * @param {Object}  links  Catalog context links (see reasonMessage()).
 * @return {string} Message, possibly with one <a></a> pair.
 */
export function reasonMarkup( reason, manage = false, links = {} ) {
	const parts = splitCode( reason );
	switch ( parts[ 0 ] ) {
		case 'pro_missing':
			return __(
				'This is a WPMozo Pro pattern. <a>Get WPMozo Pro</a> to use it.',
				'wpmozo-blocks-and-addons'
			);
		case 'pro_inactive':
			return links.plugins
				? __(
						'WPMozo Pro is installed but not active. <a>Activate it</a> to use this pattern.',
						'wpmozo-blocks-and-addons'
				  )
				: __(
						'WPMozo Pro is installed but not active. Ask your administrator to activate it.',
						'wpmozo-blocks-and-addons'
				  );
		case 'pro_outdated':
			return withUpdateAdvice(
				parts[ 1 ]
					? sprintf(
							/* translators: %s: version number. */
							__(
								'Needs WPMozo Pro %s or newer.',
								'wpmozo-blocks-and-addons'
							),
							parts[ 1 ]
					  )
					: __(
							'Your version of WPMozo Pro doesn’t include the pattern library.',
							'wpmozo-blocks-and-addons'
					  ),
				!! links.updates
			);
		case 'license_inactive':
			return manage
				? __(
						'<a>Activate your WPMozo Pro licence</a> on this site to use this pattern.',
						'wpmozo-blocks-and-addons'
				  )
				: __(
						'This pattern needs WPMozo Pro with a licence activated on this site. Ask your administrator.',
						'wpmozo-blocks-and-addons'
				  );
		case 'license_expired':
			return __(
				'Your WPMozo Pro licence has expired. <a>Renew it</a> to insert Pro patterns. Pro patterns already on your pages keep working.',
				'wpmozo-blocks-and-addons'
			);
		case 'license_revoked':
			return __(
				'The <a>WPMozo Pro licence</a> for this site is no longer active.',
				'wpmozo-blocks-and-addons'
			);
		case 'entitlement_unavailable':
			return __(
				'Pro patterns can’t be checked right now.',
				'wpmozo-blocks-and-addons'
			);
		case 'block_missing':
			return sprintf(
				/* translators: %s: block name. */
				__(
					'Needs the “%s” block, which isn’t installed.',
					'wpmozo-blocks-and-addons'
				),
				blockTitle( parts[ 1 ] )
			);
		case 'block_disabled':
			return (
				sprintf(
					/* translators: %s: block name. */
					__(
						'Uses the “%s” block, which is turned off in the <a>WPMozo settings</a>.',
						'wpmozo-blocks-and-addons'
					),
					// No angle brackets from the title: the result is parsed for <a></a>.
					blockTitle( parts[ 1 ] ).replace( /[<>]/g, '' )
				) +
				' ' +
				( links.settings
					? __(
							'Turn it on to use this pattern.',
							'wpmozo-blocks-and-addons'
					  )
					: __(
							'Ask your administrator to turn it on.',
							'wpmozo-blocks-and-addons'
					  ) )
			);
		case 'plugin_missing':
			return parts[ 1 ] === 'woocommerce'
				? __( 'Needs WooCommerce.', 'wpmozo-blocks-and-addons' )
				: __(
						'Needs a plugin that isn’t active.',
						'wpmozo-blocks-and-addons'
				  );
		case 'lite_outdated':
			return withUpdateAdvice(
				parts[ 1 ]
					? sprintf(
							/* translators: %s: version number. */
							__(
								'Needs WPMozo Blocks %s or newer.',
								'wpmozo-blocks-and-addons'
							),
							parts[ 1 ]
					  )
					: __(
							'Needs a newer version of WPMozo Blocks.',
							'wpmozo-blocks-and-addons'
					  ),
				!! links.updates
			);
		case 'wp_outdated':
			return __(
				'Needs a newer version of WordPress.',
				'wpmozo-blocks-and-addons'
			);
		case 'role_unfiltered_html':
			return __(
				'Your user role can’t save this pattern’s styling, so it would break when saved. An administrator or editor can add it.',
				'wpmozo-blocks-and-addons'
			);
		case 'invalid_content':
			return __(
				'This pattern can’t be used right now.',
				'wpmozo-blocks-and-addons'
			);
	}
	return __( 'This pattern isn’t available.', 'wpmozo-blocks-and-addons' );
}

/**
 * The action that resolves a reason, when the user can take it.
 *
 * @param {string}  reason     Reason code.
 * @param {boolean} manage     Whether the user can manage the licence.
 * @param {Object}  links      Catalog context links (see reasonMessage()).
 * @param {string}  licenseUrl Pro licence screen URL.
 * @return {?Object} { label, href, external } or null.
 */
export function reasonAction(
	reason,
	manage = false,
	links = {},
	licenseUrl = ''
) {
	const code = splitCode( reason )[ 0 ];
	if ( code === 'pro_missing' && links.pro_upgrade ) {
		return {
			label: __( 'Get WPMozo Pro', 'wpmozo-blocks-and-addons' ),
			href: links.pro_upgrade,
			external: true,
		};
	}
	if ( code === 'pro_inactive' && links.plugins ) {
		return {
			label: __( 'Go to Plugins', 'wpmozo-blocks-and-addons' ),
			href: links.plugins,
		};
	}
	if (
		( code === 'pro_outdated' || code === 'lite_outdated' ) &&
		links.updates
	) {
		return {
			label: __( 'Go to Updates', 'wpmozo-blocks-and-addons' ),
			href: links.updates,
		};
	}
	if ( code === 'block_disabled' && links.settings ) {
		// A new tab: the user comes back to the editor after turning the block on.
		return {
			label: __( 'Open WPMozo settings', 'wpmozo-blocks-and-addons' ),
			href: links.settings,
			external: true,
		};
	}
	if ( code.startsWith( 'license_' ) && manage && licenseUrl ) {
		return {
			label: __( 'Manage licence', 'wpmozo-blocks-and-addons' ),
			href: licenseUrl,
		};
	}
	return null;
}

/**
 * Message for a failed insert.
 *
 * @param {Error}  error ImportError, REST error or other error.
 * @param {Object} links Catalog context links (see reasonMessage()).
 * @return {string} Message.
 */
export function insertErrorMessage( error, links = {} ) {
	if ( error?.problems ) {
		const parts = splitCode( error.problems[ 0 ] || '' );
		if ( parts[ 0 ] === 'missing' || parts[ 0 ] === 'unsupported' ) {
			return sprintf(
				/* translators: %s: block name. */
				__(
					'Nothing was inserted: the “%s” block isn’t available in this editor.',
					'wpmozo-blocks-and-addons'
				),
				blockTitle( parts[ 1 ] )
			);
		}
		if ( parts[ 0 ] === 'not_allowed' ) {
			return __(
				'Nothing was inserted: this pattern can’t be placed here. Select another spot and try again.',
				'wpmozo-blocks-and-addons'
			);
		}
		if ( parts[ 0 ] === 'unknown_attribute' ) {
			return __(
				'Nothing was inserted: this pattern needs a newer version of a block plugin.',
				'wpmozo-blocks-and-addons'
			);
		}
		return __(
			'Nothing was inserted: the pattern didn’t pass the editor’s checks.',
			'wpmozo-blocks-and-addons'
		);
	}
	if ( error?.data?.reasons?.length ) {
		return reasonMessage( error.data.reasons[ 0 ], false, links );
	}
	return (
		error?.message ||
		__(
			'Nothing was inserted: the pattern couldn’t be loaded.',
			'wpmozo-blocks-and-addons'
		)
	);
}
