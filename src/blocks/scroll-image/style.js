import {convertInlineStyleStr} from '../../common/utils.js';

const generateDynamicStyle = ({attributes, clientId}) => {

	let styles = `#block-${attributes.ID}{`,
	toConvertStyles = [
		'image'
	];
	let convertedStyle = convertInlineStyleStr( toConvertStyles, attributes );

	let imageAlignment = attributes.imageAlignment,
		wrapperDimensions = '';

	if( 'left' == imageAlignment ) {
		wrapperDimensions = 'margin-left: 0px !important;margin-right: auto !important;';
	}else if( 'center' == imageAlignment ) {
		wrapperDimensions = 'margin-left: auto !important;margin-right: auto !important;';
	}else if( 'right' == imageAlignment ) {
		wrapperDimensions = 'margin-left: auto !important;margin-right: 0px !important;';
	}

	// Width and height with their unit: a size saved without one ("400", from markup made outside the
	// sidebar) gets the size's own unit setting, px when none is set; "400px", "60%", "50vh" are used as
	// they are. An empty, reset or unset size prints nothing, so the default width and height apply.
	const withUnit = ( value, unit ) => {
		const sizeValue = ( undefined === value || null === value ) ? '' : String( value ).trim();
		return /^-?(\d+\.?\d*|\.\d+)$/.test( sizeValue ) ? `${ sizeValue }${ unit || 'px' }` : sizeValue;
	};
	const containerWidth = withUnit( attributes.containerWidth, attributes.containerWidthUnit ),
		containerHeight = withUnit( attributes.containerHeight, attributes.containerHeightUnit );

	styles += `.wpmozo-bna-scroll-image-wrapper{
		${ containerWidth ? `width: ${containerWidth} !important;` : '' }
		${ containerHeight ? `height: ${containerHeight} !important;` : '' }
		${wrapperDimensions}
	}
	.wpmozo-bna-scroll-image-inner-wrap img{ 
		transition: all ${attributes.scrollSpeed}s ease-out;
	}
	.wpmozo-bna-scroll-image-wrapper{
		${convertedStyle.image}
	}`

	styles += `}`;
	return styles;
};

export default generateDynamicStyle;