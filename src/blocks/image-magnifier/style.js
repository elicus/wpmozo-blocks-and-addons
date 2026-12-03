
const generateDynamicStyle = ({attributes, clientId}) => {

	const lenseBorderColor = attributes.lenseBorderColor ?? '#000';

	// Sizes: a saved number (or unset) keeps its old text; a "12em"-style string from WpmozoRangeSize is used as it is.
	const size = ( value, unit ) => ( 'string' === typeof value ? value : `${ value }${ unit }` );

	let styles = `#block-${attributes.ID}{`;

	styles += `.wpmozo-bna-image-magnifier-wrapper .magnify{
		justify-content: ${attributes.imageAlignment};
	}
	.magnify > .magnify-lens{
		width: ${ size( attributes.lensWidth, 'px' ) } !important;
		height: ${ size( attributes.lensWidth, 'px' ) } !important;
	}
	.magnify .magnify-lens{
		box-shadow: 0 0 0 ${ size( attributes.lenseBorderWidth, 'px' ) } ${lenseBorderColor};
	}
	.magnify img{
		width: ${ size( attributes.imageWidth, '%' ) } !important;
		max-width: ${ size( attributes.imageMaxWidth, '%' ) } !important;
	}
	`;

	styles += `}`;
	return styles;
};

export default generateDynamicStyle;
