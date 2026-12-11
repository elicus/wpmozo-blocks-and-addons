/**
 * Unit tests for the licence messages (PL-D34: an expired licence locks every new premium
 * insertion; content already on pages keeps working).
 */
import { reasonAction, reasonMarkup, reasonMessage } from '../messages';

jest.mock(
	'@wordpress/i18n',
	() => ( {
		__: ( text ) => text,
		sprintf: ( format, ...values ) =>
			values.reduce(
				( out, value ) => out.replace( '%s', value ),
				format
			),
	} ),
	{ virtual: true }
);
jest.mock( '@wordpress/blocks', () => ( { getBlockType: () => undefined } ), {
	virtual: true,
} );

describe( 'reasonMessage: license_expired', () => {
	const message = reasonMessage( 'license_expired' );

	it( 'asks for a renewal to insert Pro patterns', () => {
		expect( message ).toMatch( /expired/ );
		expect( message ).toMatch( /Renew it to insert Pro patterns/ );
	} );

	it( 'says patterns already on pages keep working', () => {
		expect( message ).toMatch( /already on your pages keep working/ );
	} );

	it( 'never promises access by release date', () => {
		expect( message ).not.toMatch( /released/i );
	} );

	it( 'is the same for licence managers and other users', () => {
		expect( reasonMessage( 'license_expired', true ) ).toBe( message );
	} );
} );

describe( 'reasonMessage: other licence states', () => {
	it( 'keeps the inactive, revoked and unavailable messages', () => {
		expect( reasonMessage( 'license_inactive', true ) ).toMatch(
			/Activate your WPMozo Pro licence/
		);
		expect( reasonMessage( 'license_revoked' ) ).toMatch(
			/no longer active/
		);
		expect( reasonMessage( 'entitlement_unavailable' ) ).toMatch(
			/can’t be checked right now/
		);
	} );
} );

const links = {
	pro_upgrade: 'https://example.com/pro',
	plugins: 'plugins.php',
	updates: 'update-core.php',
	settings: 'admin.php?page=wpmozo-blocks-and-addons',
};

describe( 'reasonMessage: Pro states of the teaser source', () => {
	it( 'invites a site without Pro to get it', () => {
		expect( reasonMessage( 'pro_missing' ) ).toMatch( /Get WPMozo Pro/ );
	} );

	it( 'asks to activate an inactive Pro, or to ask an administrator', () => {
		expect( reasonMessage( 'pro_inactive', false, links ) ).toMatch(
			/Activate it to use this pattern/
		);
		expect( reasonMessage( 'pro_inactive' ) ).toMatch(
			/Ask your administrator to activate it/
		);
	} );

	it( 'asks to update a Pro without the library', () => {
		expect( reasonMessage( 'pro_outdated', false, links ) ).toMatch(
			/doesn’t include the pattern library\. Update it/
		);
	} );
} );

describe( 'reasonMessage: version requirements', () => {
	it( 'names the Lite and Pro versions a pattern needs', () => {
		expect( reasonMessage( 'lite_outdated:1.11.0', false, links ) ).toBe(
			'Needs WPMozo Blocks 1.11.0 or newer. Update it to use this pattern.'
		);
		expect( reasonMessage( 'pro_outdated:1.3.0', false, links ) ).toBe(
			'Needs WPMozo Pro 1.3.0 or newer. Update it to use this pattern.'
		);
	} );

	it( 'tells users who can’t update to ask an administrator', () => {
		expect( reasonMessage( 'lite_outdated:1.11.0' ) ).toMatch(
			/Ask your administrator to update it/
		);
	} );

	it( 'keeps a message for an outdated Lite without a version', () => {
		expect( reasonMessage( 'lite_outdated' ) ).toMatch(
			/Needs a newer version of WPMozo Blocks/
		);
	} );
} );

describe( 'reasonAction', () => {
	it( 'links each reason to the screen that resolves it', () => {
		expect( reasonAction( 'pro_missing', false, links ) ).toEqual( {
			label: 'Get WPMozo Pro',
			href: links.pro_upgrade,
			external: true,
		} );
		expect( reasonAction( 'pro_inactive', false, links ).href ).toBe(
			links.plugins
		);
		expect( reasonAction( 'pro_outdated:1.3.0', false, links ).href ).toBe(
			links.updates
		);
		expect( reasonAction( 'lite_outdated', false, links ).href ).toBe(
			links.updates
		);
		expect(
			reasonAction( 'license_expired', true, links, 'license' ).href
		).toBe( 'license' );
	} );

	it( 'offers nothing the user can’t do', () => {
		expect( reasonAction( 'pro_inactive' ) ).toBeNull();
		expect( reasonAction( 'lite_outdated:1.11.0' ) ).toBeNull();
		expect(
			reasonAction( 'license_expired', false, links, 'license' )
		).toBeNull();
	} );
} );

describe( 'a block turned off in the WPMozo settings', () => {
	it( 'asks to turn it on, or to ask an administrator', () => {
		expect(
			reasonMessage( 'block_disabled:wpmozo/x', false, links )
		).toMatch(
			/turned off in the WPMozo settings\. Turn it on to use this pattern\./
		);
		expect( reasonMessage( 'block_disabled:wpmozo/x' ) ).toMatch(
			/Ask your administrator to turn it on/
		);
	} );

	it( 'links to the WPMozo settings in a new tab, only for settings managers', () => {
		expect(
			reasonAction( 'block_disabled:wpmozo/x', false, links )
		).toEqual( {
			label: 'Open WPMozo settings',
			href: links.settings,
			external: true,
		} );
		expect( reasonAction( 'block_disabled:wpmozo/x' ) ).toBeNull();
	} );
} );

describe( 'reasonMarkup: the words the overlay links', () => {
	it( 'marks “Get WPMozo Pro” and “WPMozo settings”', () => {
		expect( reasonMarkup( 'pro_missing' ) ).toBe(
			'This is a WPMozo Pro pattern. <a>Get WPMozo Pro</a> to use it.'
		);
		expect( reasonMarkup( 'block_disabled:wpmozo/x', false, links ) ).toBe(
			'Uses the “wpmozo/x” block, which is turned off in the <a>WPMozo settings</a>. Turn it on to use this pattern.'
		);
	} );

	it( 'keeps plain text free of the markers', () => {
		expect( reasonMessage( 'pro_missing' ) ).toBe(
			'This is a WPMozo Pro pattern. Get WPMozo Pro to use it.'
		);
		expect( reasonMessage( 'block_disabled:wpmozo/x' ) ).not.toMatch(
			/<a>/
		);
	} );
} );

describe( 'reasonMarkup: every notice with an action marks its words', () => {
	it.each( [
		[ 'pro_inactive', '<a>Activate it</a>' ],
		[ 'pro_outdated', '<a>Update it</a>' ],
		[ 'pro_outdated:1.3.0', '<a>Update it</a>' ],
		[ 'lite_outdated:1.11.0', '<a>Update it</a>' ],
		[ 'license_inactive', '<a>Activate your WPMozo Pro licence</a>' ],
		[ 'license_expired', '<a>Renew it</a>' ],
		[ 'license_revoked', '<a>WPMozo Pro licence</a>' ],
	] )( '%s', ( reason, words ) => {
		expect( reasonMarkup( reason, true, links ) ).toContain( words );
		expect( reasonMessage( reason, true, links ) ).not.toMatch( /<\/?a>/ );
	} );

	it( 'marks nothing in the "ask your administrator" variants', () => {
		expect( reasonMarkup( 'pro_inactive' ) ).not.toContain( '<a>' );
		expect( reasonMarkup( 'lite_outdated:1.11.0' ) ).not.toContain( '<a>' );
		expect( reasonMarkup( 'license_inactive' ) ).not.toContain( '<a>' );
	} );
} );
