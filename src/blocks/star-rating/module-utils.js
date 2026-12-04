/**
 * module-utils.js
 * Utility functions for the rating value and rating icons.
 */
import { useEffect, useState } from '@wordpress/element';

// Icon helpers.
export const isSmiley = ( icon ) => [ "smiley_scale" ].includes( icon );

export const getIconKey = ( icon, type, mood ) => {
	if ( isSmiley(icon) && mood ) return `${icon}/${mood}_${type}`;
	return `${icon}-${type}`;
};

/**
 * Rating, scale and the fill of every icon, using the exact rating (no rounding).
 *
 * @param   {object} attributes
 * @returns {{rateIcon: string, rating: number, ratingOutOf: number, fills: number[]}}
 *          fills: percent per icon, 100 filled, 0 empty, anything between is the partial icon.
 */
export const getRatingData = ( attributes ) => {
	const rateIcon = ( attributes.rateIcon ) ?? 'default';

	// ratingOutOf (force 5 for smiley scale).
	let ratingOutOf = ( attributes.ratingOutOf && '' !== attributes.ratingOutOf ) ? attributes.ratingOutOf : 5;
	if ( isSmiley( rateIcon ) ) {
		ratingOutOf = 5;
	}

	let rating = parseFloat( attributes.rating );
	if ( rating > ratingOutOf ) {
		rating = ratingOutOf;
	}

	const fills = [];
	for ( let i = 1; i <= ratingOutOf; i++ ) {
		// Rounded to 0.1% so float noise (4.8 - 4 = 0.7999…) gives a clean 80.
		fills.push( Math.min( 100, Math.max( 0, Math.round( ( rating - i + 1 ) * 1000 ) / 10 ) ) );
	}

	return { rateIcon, rating, ratingOutOf, fills };
};

// 50% is the stylesheet default, so a half icon keeps its original markup.
const getFillStyle = ( fill ) => ( 50 === fill ? undefined : { '--wpmozo-star-fill': `${ fill }%` } );

/**
 * Rating icons. SVG icons are empty placeholders (data-wpmozo-icon names the icon file);
 * render.php adds the SVG on the front end and the editor passes `svgs` to fill them in.
 * A partial icon shows the filled icon over the empty one, cut at its fill.
 *
 * @param   {string}      rateIcon
 * @param   {number[]}    fills From getRatingData().
 * @param   {object|null} svgs  Icon file name => SVG markup (editor only).
 * @returns {JSX.Element[]}
 */
export const renderRatingIcons = ( rateIcon, fills, svgs = null ) => fills.map( ( fill, index ) => {
	const mood = index + 1;
	let type = 'half_filled';
	if ( 100 === fill ) {
		type = 'filled';
	} else if ( 0 === fill ) {
		type = 'empty';
	}

	if ( 'default' === rateIcon ) {
		return (
			<span className={ `wpmozo_star_rating_star wpmozo_star_rating_${ type }_star` }
				style={ 'half_filled' === type ? getFillStyle( fill ) : undefined }
				key={ mood }
			/>
		);
	}

	const iconProps = ( iconType, className ) => {
		const key   = getIconKey( rateIcon, iconType, mood );
		const props = { className, 'data-wpmozo-icon': key };
		if ( svgs ) {
			props.dangerouslySetInnerHTML = { __html: svgs[ key ] || '' };
		}
		return props;
	};
	const className = `wpmozo_star_rating_star wpmozo-rating-icon-custom wpmozo_star_rating_${ type } wpmozo-rating-icon-${ rateIcon }`;

	if ( 'half_filled' !== type ) {
		return <span { ...iconProps( type, className ) } key={ mood } />;
	}
	return (
		<span className={ className } style={ getFillStyle( fill ) } key={ mood }>
			<span { ...iconProps( 'empty', 'wpmozo_star_rating_icon_empty' ) } />
			<span { ...iconProps( 'filled', 'wpmozo_star_rating_icon_fill' ) } />
		</span>
	);
} );

// Icon SVGs loaded in the editor, shared by all blocks (never stored in attributes).
const svgCache    = {};
const svgRequests = {};

const loadIconSVG = ( key ) => {
	if ( ! svgRequests[ key ] ) {
		// Same files as before: rate-icons/<icon>-<type>.svg or rate-icons/smiley_scale/<mood>_<type>.svg.
		svgRequests[ key ] = window.fetch( `${ wpmozo_bna_editor_object.assets_url }rate-icons/${ key }.svg` )
			.then( ( res ) => ( res.ok ? res.text() : '' ) )
			.catch( () => '' )
			.then( ( svg ) => {
				// Same clean-up as render.php: drop the XML declaration and editor comments.
				svgCache[ key ] = svg.replace( /<\?xml[\s\S]*?\?>|<!--[\s\S]*?-->/g, '' ).trim();
			} );
	}
	return svgRequests[ key ];
};

/**
 * Loads the filled and empty SVGs of an icon set for the editor preview.
 *
 * @param   {string} rateIcon
 * @param   {number} ratingOutOf
 * @returns {object} Icon file name => SVG markup.
 */
export const useRateIconSVGs = ( rateIcon, ratingOutOf ) => {
	const [ , setLoaded ] = useState( 0 );
	const keys = [];
	if ( 'default' !== rateIcon ) {
		const moods = isSmiley( rateIcon ) ? ratingOutOf : 1;
		for ( let mood = 1; mood <= moods; mood++ ) {
			keys.push( getIconKey( rateIcon, 'filled', mood ), getIconKey( rateIcon, 'empty', mood ) );
		}
	}

	useEffect( () => {
		let active = true;
		const missing = keys.filter( ( key ) => undefined === svgCache[ key ] );
		if ( missing.length ) {
			Promise.all( missing.map( loadIconSVG ) ).then( () => {
				if ( active ) {
					setLoaded( ( count ) => count + 1 );
				}
			} );
		}
		return () => {
			active = false;
		};
	}, [ keys.join() ] ); // eslint-disable-line react-hooks/exhaustive-deps

	return svgCache;
};
