import { __ } from '@wordpress/i18n';
import { Fragment, useEffect } from "@wordpress/element";
import { useBlockProps, RichText } from '@wordpress/block-editor';
import Inspector from './inspector';

/**
 * Lets webpack process CSS, SASS or SCSS files referenced in JavaScript files.
 * Those files can contain any CSS code that gets applied to the editor.
 *
 * @see https://www.npmjs.com/package/@wordpress/scripts#using-css
 */
import generateDynamicStyle from "./style";

import {
	getRatingData,
	renderRatingIcons,
	useRateIconSVGs,
} from "./module-utils"; // import utils.
import { mergeWrapperProps } from '../../common/utils.js';

const Edit = ( props ) => {

	const { attributes, setAttributes, clientId } = props,
		wrapArgs = attributes?.ID && mergeWrapperProps( { 
			className: `wpmozo-star-rating${ attributes?.wrapIsHover ? ' is_hover' : '' }` ,
			style: {}
		}, attributes ),
		wrapProps = wrapArgs?.wrapprops,
		blockProps = useBlockProps(wrapProps),
		wrapStyle = wrapArgs?.wrapStyle,
		isEdit = true;
	// Ensure ID is set once (no render-time mutation).
	useEffect( () => {
		if ( attributes.ID !== clientId ) {
			setAttributes( { ID: clientId } );
		}
		const updates = {};
		if ( attributes.ID !== clientId ) {
			updates.ID = clientId;
		}

		// wrapStyle recalculate karke attribute mein store karo
		if ( attributes.ID ) {
			if ( wrapStyle && wrapStyle !== attributes.wrapStyle ) {
				updates.wrapStyle = wrapStyle;
			}
		}

		if ( Object.keys( updates ).length ) {
			setAttributes( updates );
		}
	}, [ clientId, JSON.stringify( attributes ) ] ); // eslint-disable-line react-hooks/exhaustive-deps.

	const imageUrl    = ( attributes.image ) ? attributes.image : '';
	const showRateNum = ( attributes.showRateNum ) ?? true;

	// Exact rating (no rounding), same as save.js.
	const { rateIcon, rating, ratingOutOf, fills } = getRatingData( attributes );

	// Icon SVGs for the preview, loaded into memory (not stored in attributes).
	const iconSVGs = useRateIconSVGs( rateIcon, ratingOutOf );

	let ratingWrapper = '';
	if ( rating && rating > 0 ) {
		let rating_number   = '';

		if ( true === showRateNum ) {
			rating_number = <span className="wpmozo_star_rating_number">({rating}/{ratingOutOf})</span>;
		}

		ratingWrapper = (
			<div className="wpmozo_star_rating_rating_wrapper">
				<span itemProp="starRating" itemScope itemType="http://schema.org/Rating">
					<meta itemProp="ratingValue" content={ String( rating ) } />
					<span className="wpmozo_star_rating_stars">{ renderRatingIcons( rateIcon, fills, iconSVGs ) }</span>
					{ rating_number }
				</span>
			</div>
		);
	}

	return (
		<Fragment>
			<Inspector attributes={attributes} setAttributes={setAttributes} />
			<style>{ generateDynamicStyle( { attributes, isEdit } ) }</style>

			<div {...blockProps} id={`block-${clientId}`}>
				<div className="wpmozo_star_rating_wrapper">
					{ ( imageUrl && '' !== imageUrl ) && (
						<div className="wpmozo_star_rating_image_container">
							<img src={ imageUrl } alt={ attributes?.imageCustomAlt || attributes?.imageAlt || '' } className="wpmozo_star_rating_image" />
						</div>
					) }
					<div className="wpmozo_star_rating_title_container">
						{ ( false === attributes.hideTitle ) && (
							<RichText
								className="wpmozo_star_rating_title"
								tagName={ attributes.titleLevel }
								value={ attributes.title }
								onChange={ ( newValue ) => setAttributes( { title: newValue } ) }
								placeholder={ __( 'Title', 'wpmozo-blocks-and-addons' ) }
							/>
						) }
						{ ratingWrapper }
					</div>
					<div className="wpmozo_star_rating_description">
						<RichText tagName="div"
							className="wpmozo_star_rating_description"
							value={ attributes.description }
							onChange={ ( newValue ) => setAttributes( { description: newValue } ) }
						/>
					</div>
				</div>
			</div>
		</Fragment>
	);
}

export default Edit;