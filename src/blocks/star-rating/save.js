import { RichText, useBlockProps } from '@wordpress/block-editor';
import generateDynamicStyle from "./style";
import { mergeWrapperProps } from '../../common/utils.js';
import { getRatingData, renderRatingIcons } from './module-utils';

const Save = ( { attributes } ) => {

	const clientId = attributes.ID,
		wrapArgs = attributes?.ID && mergeWrapperProps( { 
			className: 'wpmozo-star-rating' ,
			style: {}
		}, attributes ),
		wrapProps = wrapArgs?.wrapprops,
		blockProps = useBlockProps.save(wrapProps),
		wrapStyle = wrapArgs?.wrapStyle;

	const imageUrl    = ( attributes.image ) ? attributes.image : '';
	const showRateNum = ( attributes.showRateNum ) ?? true;

	// Exact rating (no rounding); SVG icons are saved as placeholders that render.php fills in.
	const { rateIcon, rating, ratingOutOf, fills } = getRatingData( attributes );

	let ratingWrapper = '';
	if ( rating && rating > 0 ) {
		let rating_number = '';

		if ( true === showRateNum ) {
			rating_number = <span className="wpmozo_star_rating_number">({rating}/{ratingOutOf})</span>;
		}

		ratingWrapper = <div className="wpmozo_star_rating_rating_wrapper">
			<span itemprop="starRating" itemscope itemtype="http://schema.org/Rating">
				<meta itemprop="ratingValue" content={rating} />
				<span className="wpmozo_star_rating_stars">{ renderRatingIcons( rateIcon, fills ) }</span>
				{rating_number}
			</span>
		</div>;
	}

	return (
		<>
			<style>{ generateDynamicStyle( { attributes } ) }</style>

			<div {...blockProps} id={`block-${clientId}`}>
				<div className="wpmozo_star_rating_wrapper">
					{ ( imageUrl && '' !== imageUrl ) && (
						<div className="wpmozo_star_rating_image_container">
							<img src={ imageUrl } alt={ attributes?.imageCustomAlt || attributes?.imageAlt || '' } class="wpmozo_star_rating_image" />
						</div>
					) }
					<div className="wpmozo_star_rating_title_container">
						{ ( false === attributes.hideTitle ) && (
							<RichText.Content
								className="wpmozo_star_rating_title"
								tagName={ attributes.titleLevel }
								value={ attributes.title }
							/>
						) }
						{ ratingWrapper }
					</div>
					<div className="wpmozo_star_rating_description">
						<RichText.Content tagName="p"
							className="wpmozo_star_rating_description"
							value={ attributes.description }
						/>
					</div>
				</div>
			</div>
		</>
	);
}

export default Save;
