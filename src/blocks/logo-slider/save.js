import { useBlockProps, useInnerBlocksProps } from "@wordpress/block-editor";
import { wpmozo_is_empty, mergeWrapperProps } from '../../common/utils';
import generateDynamicStyle from './style';

export default function save({ attributes }) {

	const ID = attributes.ID,
		wrapArgs = attributes?.ID && mergeWrapperProps( { 
			className: 'wpmozo-bna-logo-slider-main' ,
			style: {}
		}, attributes ),
		wrapProps = wrapArgs?.wrapprops,
		blockProps = useBlockProps.save(wrapProps),
		wrapStyle = wrapArgs?.wrapStyle;

	let buttonNextClass = ( ! wpmozo_is_empty( attributes.nextSlideArrow ) )
			? `custom-swiper-button-next swiper-button-next ${attributes.nextSlideArrow}`
			: 'swiper-button-next',
		buttonPrevClass = ( ! wpmozo_is_empty( attributes.previousSlideArrow ) )
			? `custom-swiper-button-prev swiper-button-prev ${attributes.previousSlideArrow}`
			: 'swiper-button-prev',
		paginationClass = ( attributes.enableDynamicDots ) ? ' swiper-pagination-bullets-dynamic' : '';


	// The slider is always saved and holds its logo item blocks. It used to save nothing (dropping
	// the items) when `images`, which only seeds the items in the editor, was empty, as it is for a
	// slider from a pattern, a copied layout or code. Validation compares the slider without its
	// items, so its markup cannot depend on them.
	const innerBlocksProps = useInnerBlocksProps.save( blockProps );

	let autoplay = 'false';

	if ( attributes.autoplay ) {
		autoplay = 'true';
	}

	let dataAttr = {
		logoPerSlide: attributes.logoPerSlide,
		spaceBetweenSlides: attributes.spaceBetweenSlides,
		slidesPerGroup: attributes.slidesPerGroup,
		tabletLogoPerSlide: attributes.tabletLogoPerSlide,
		tabletSlidesPerGroup: attributes.tabletSlidesPerGroup,
		tabletSpaceBetweenSlides: attributes.tabletSpaceBetweenSlides,
		mobileLogoPerSlide: attributes.mobileLogoPerSlide,
		mobileSpaceBetweenSlides: attributes.mobileSpaceBetweenSlides,
		mobileSlidesPerGroup: attributes.mobileSlidesPerGroup,
		nextSlideArrow: attributes.nextSlideArrow,
		previousSlideArrow: attributes.previousSlideArrow,
		sliderLoop: attributes.sliderLoop,
		transitionDuration: attributes.transitionDuration,
		showArrow: attributes.showArrow,
		showControlDot: attributes.showControlDot,
		dynamicBullets: attributes.dynamicBullets,
		autoplay: autoplay,
		pauseOnHover: attributes.pauseOnHover,
		autoplaySpeed: attributes.autoplaySpeed,
		clientId: ID
	}

	return (
		<>
			<style>
				{generateDynamicStyle({attributes, ID})}
			</style>
			<div {...innerBlocksProps} id={`block-${ID}`}>
				<div className="wpmozo-bna-logo-slider-wrap" data-attr={JSON.stringify(dataAttr)}>
					<div className="wpmozo-bna-logo-slider-inner-wrap">
						<div className="swiper swiper-container" data-client-id={ID}>
							<div className="swiper-wrapper">
								{innerBlocksProps.children}
							</div>
						</div>
						{attributes.showControlDot &&
							<div className="wpmozo-bna-logo-slider-pagination">
								<div
									className={`swiper-pagination ${attributes.controlDotStyle}${paginationClass}`}></div>
							</div>
						}
						{attributes.showArrow &&
							<>
								<div
									className={`wpmozo-bna-logo-slider-navigation wpmozo-bna-arrows-${attributes.arrowsPosition}`}>
									<div className={buttonNextClass}></div>
									<div className={buttonPrevClass}></div>
								</div>
							</>
						}
					</div>
				</div>
			</div>
		</>
	);
}
