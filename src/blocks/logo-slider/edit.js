import { __ } from "@wordpress/i18n";
import { Fragment, useEffect } from "@wordpress/element";
import {
	useBlockProps,
	MediaPlaceholder,
	useInnerBlocksProps
} from '@wordpress/block-editor';
import Inspector from './inspector';
import generateDynamicStyle from "./style";
import { wpmozo_is_empty, mergeWrapperProps } from '../../common/utils';
import { useSelect, useDispatch, useRegistry } from '@wordpress/data';
import { createBlock } from '@wordpress/blocks';

/**
 * Lets webpack process CSS, SASS or SCSS files referenced in JavaScript files.
 * Those files can contain any CSS code that gets applied to the editor.
 *
 * @see https://www.npmjs.com/package/@wordpress/scripts#using-css
 */

export default function Edit(props) {

	const attributes = props.attributes,
		setAttributes = props.setAttributes,
		clientId = props.clientId,
		ID = clientId,
		wrapArgs = attributes?.ID && mergeWrapperProps( { 
			className: `wpmozo-bna-logo-slider-main${ attributes?.wrapIsHover ? ' is_hover' : '' }` ,
			style: {}
		}, attributes ),
		wrapProps = wrapArgs?.wrapprops,
		blockProps = useBlockProps(wrapProps),
		wrapStyle = wrapArgs?.wrapStyle,
		buttonNextClass = ( !wpmozo_is_empty( attributes.nextSlideArrow ) )
			? `custom-swiper-button-next swiper-button-next ${attributes.nextSlideArrow}`
			: 'swiper-button-next',
		buttonPrevClass = ( !wpmozo_is_empty( attributes.previousSlideArrow ) )
			? `custom-swiper-button-prev swiper-button-prev ${attributes.previousSlideArrow}`
			: 'swiper-button-prev';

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
	useEffect(() => {
		const event = new CustomEvent('propsChanged');
		window.dispatchEvent(event);
		const iframe = document.querySelector('iframe[name="editor-canvas"]');
		if (iframe?.contentWindow) {
			iframe.contentWindow.dispatchEvent(event);
		}
	}, [props]);

	let paginationClass = ( attributes.enableDynamicDots ) ? ' swiper-pagination-bullets-dynamic' : '';

	if (
		attributes.enableDynamicDots &&
		(
			'stretched_dot' === attributes.controlDotStyle ||
			'line' === attributes.controlDotStyle ||
			'rounded_line' === attributes.controlDotStyle
		)
	) {
		paginationClass = '';
	}
    

	const innerBlocks = !wpmozo_is_empty(attributes.images)
	? attributes.images.map((logo) => [
		'wpmozo/logo-slider-item',
		{
			logo,
			lock: {
				remove: true,
				move: false,
			},
		},
	])
	: [];
	const { insertBlocks } = useDispatch('core/block-editor');
	const registry = useRegistry();

	// Add the selected or uploaded logos as items. Uploads can finish one by one, so this can run several
	// times: a logo is added once, when it has its real URL (never the temporary blob: one).
	const addLogos = ( media ) => {
		const { getBlock } = registry.select( 'core/block-editor' );
		const { replaceInnerBlocks, updateBlockAttributes } = registry.dispatch( 'core/block-editor' );
		const block = getBlock( clientId );
		if ( ! block ) {
			return; // The block was removed during the upload.
		}

		const logos = Array.isArray( block.attributes.images ) ? [ ...block.attributes.images ] : [];
		const newLogos = [];
		const replaced = [];
		( Array.isArray( media ) ? media : [ media ] ).forEach( ( logo ) => {
			if ( ! logo?.url || logo.url.startsWith( 'blob:' ) ) {
				return;
			}
			const index = logos.findIndex( ( added ) => logo.id ? added?.id === logo.id : added?.url === logo.url );
			if ( -1 === index ) {
				logos.push( logo );
				newLogos.push( logo );
			} else if ( logos[ index ].url !== logo.url ) {
				// WordPress gives a large or rotated photo a new URL once its smaller copy is ready.
				logos[ index ] = logo;
				replaced.push( logo );
			}
		} );
		if ( ! newLogos.length && ! replaced.length ) {
			return;
		}

		registry.batch( () => {
			replaced.forEach( ( logo ) => block.innerBlocks
				.filter( ( item ) => item.attributes.logo?.id === logo.id )
				.forEach( ( item ) => updateBlockAttributes( item.clientId, { logo } ) ) );
			if ( newLogos.length ) {
				replaceInnerBlocks( clientId, [
					...getBlock( clientId ).innerBlocks,
					...newLogos.map( ( logo ) => createBlock( 'wpmozo/logo-slider-item', {
						logo,
						lock: {
							remove: true,
							move: false,
						},
					} ) ),
				], false );
			}
			updateBlockAttributes( clientId, { images: logos } );
		} );
	};

	const addChildBlock = () => {
        const newBlock = createBlock('wpmozo/logo-slider-item', { 
			logo:{url: typeof wpmozo_bna_editor_object !== 'undefined' ? wpmozo_bna_editor_object.placeholderImg : ''},
			lock: {
				remove: true,
				move: false,
		}});
        insertBlocks( newBlock, innerBlocks.length, clientId );
    };

	const innerBlocksProps = useInnerBlocksProps( blockProps, {
		allowedBlocks: [ 'wpmozo/logo-slider-item' ],
		template: innerBlocks,
		templateLock:false,
		renderAppender:() => (
			<button
				onClick={addChildBlock} // Custom handler to add a new child button
				type="button"
				className="wpmozo-bna-appender components-button block-editor-button-block-appender" // Default Gutenberg button style
				title={ __('Add List Item', 'wpmozo-blocks-and-addons') } // Tooltip text
			>
				{/* Plus (+) icon inside button */}
				<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false">
					<path d="M11 12.5V17.5H12.5V12.5H17.5V11H12.5V6H11V11H6V12.5H11Z"></path>
				</svg>
			</button>
		)
	});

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
		<Fragment>
			{ wpmozo_is_empty( attributes.images ) &&
				<MediaPlaceholder
					multiple={true}
					onSelect={ addLogos }
					onSelectURL={false}
					allowedTypes={['-','image']}
					labels={{
						title: __(
							'Add Logos',
							'wpmozo-blocks-and-addons'
						),
					}}
				/>
			}
			{ ! wpmozo_is_empty( innerBlocks ) &&
				<>
					<Inspector attributes={attributes} setAttributes={setAttributes} />
					<style>
						{ generateDynamicStyle({ attributes, clientId, isEdit: true }) }
					</style>
					<div {...blockProps} id={`block-${clientId}`}>
						<div className="wpmozo-bna-logo-slider-wrap" data-attr={JSON.stringify(dataAttr)}>
							<div className="wpmozo-bna-logo-slider-inner-wrap">
								<div className="swiper swiper-container" data-client-id={clientId}>
									<div className="swiper-wrapper">
										{innerBlocksProps.children}
									</div>
								</div>
								{attributes.showArrow &&
									<div
										className={`wpmozo-bna-logo-slider-navigation wpmozo-bna-arrows-${attributes.arrowsPosition}`}>
										<div className={buttonNextClass}></div>
										<div className={buttonPrevClass}></div>
									</div>
								}
								{attributes.showControlDot &&
									<div className="wpmozo-bna-logo-slider-pagination">
										<div
											className={`swiper-pagination ${attributes.controlDotStyle}${paginationClass}`}></div>
									</div>
								}
							</div>
						</div>
					</div>
				</>
			}
		</Fragment>
	);
}
