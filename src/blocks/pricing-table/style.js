import {convertInlineStyleStr} from '../../common/utils.js';
const generateDynamicStyle = ( { attributes, isEdit } ) => {
	// Sizes: a number keeps px (same CSS as before); a "2em"-style string from the unit control is used as it is.
	const size = ( value ) => ( 'string' === typeof value ? value : `${ value }px` );

	// Button font size with its unit: a value saved without one (16 from 1.9.0, or "16") gets the
	// size's own unit setting, px when none is set. Used for every button rule, including the shared
	// button typography below, which reads buttonFontSize as the button's font size.
	const withUnit = ( value, unit ) => {
		const sizeValue = ( undefined === value || null === value ) ? '' : String( value ).trim();
		return /^-?(\d+\.?\d*|\.\d+)$/.test( sizeValue ) ? `${ sizeValue }${ unit || 'px' }` : sizeValue;
	};
	const buttonFontSize = withUnit( attributes.buttonFontSize, attributes.buttonFontSizeUnit );
	// The features icon font size follows the same rule: "22" prints 22px, 2 with the unit rem prints 2rem.
	const featuresIconFontSize = withUnit( attributes.featuresIconFontSize, attributes.featuresIconFontSizeUnit );

	const {iconFontSize, separatorColor} = attributes,
		toConvertStyles = [
			'title',
			'subTitle',
			'icon',
			'headerGraphicsDimensions',
			'mainDimensions',
			'currency',
			'price',
			'period',
			'features',
			'featuresDimensions',
			'borderDimensions',
			'wrapper',
			'button',
			'buttonHover'
		];
	let convertedStyle = convertInlineStyleStr(toConvertStyles, { ...attributes, buttonFontSize });

	let normalcss = [],
	hovercss = [],
	cssExtras = [];
	const isEditor = (selector) => {return isEdit ? `,&.is_hover ${selector}` : ''};

	normalcss.push(
		( attributes.backgroundColor || convertedStyle.mainDimensions || convertedStyle.wrapper )
		? `.wpmozo-bna-pricing-table-wrapper{
				${attributes.backgroundColor ? `background-color : ${attributes.backgroundColor};` : ''}
				${convertedStyle.mainDimensions || ''}
				${convertedStyle.wrapper || ''}
		  }`
		: ''
	);

	normalcss.push(
	attributes.buttonIconType === 'image'
		? `.wpmozo-bna-pricing-table-button-wrapper .wpmozo-bna-button .wpmozo-bna-button-image img {
			width: ${buttonFontSize || "20px"};
		}`
		: ''
	);

	normalcss.push(
		( attributes.titleColor || attributes.titleAlign || convertedStyle.title )
		? `.wpmozo-bna-pricing-table-title{
				${attributes.titleColor ? `color: ${attributes.titleColor};` : ''}
				${attributes.titleAlign ? `text-align: ${attributes.titleAlign};` : ''}
				${convertedStyle.title || ''}
		  }`
		: ''
	);

	normalcss.push(
		( attributes.subTitleColor || attributes.subTitleAlign || convertedStyle.subTitle )
		? `.wpmozo-bna-pricing-table-subtitle{
				${attributes.subTitleColor ? `color: ${attributes.subTitleColor};` : ''}
				${attributes.subTitleAlign ? `text-align: ${attributes.subTitleAlign};` : ''}
				${convertedStyle.subTitle || ''}
		  }`
		: ''
	);

	normalcss.push(
		( attributes.iconAlign || attributes.iconFontSize || attributes.iconColor || convertedStyle.icon || convertedStyle.headerGraphicsDimensions )
		? `.wpmozo-bna-pricing-table-header-graphic{
				${attributes.iconAlign ? `text-align: ${attributes.iconAlign};` : ''}
				${attributes.iconFontSize ? `font-size: ${attributes.iconFontSize};` : ''}
				${attributes.iconColor ? `color: ${attributes.iconColor};` : ''}
				${convertedStyle.icon || ''}
				${convertedStyle.headerGraphicsDimensions || ''}
		  }`
		: ''
	);

	normalcss.push(
		( attributes.imageWidth || attributes.imageHeight || convertedStyle.headerGraphicsDimensions )
		? `.wpmozo-bna-pricing-table-header-graphic-inner img{
				${attributes.imageWidth ? `width: ${attributes.imageWidth};` : ''}
				${attributes.imageHeight ? `height: ${attributes.imageHeight};` : ''}
				${convertedStyle.headerGraphicsDimensions || ''}
		  }`
		: ''
	);

	normalcss.push(
		( attributes.pricealign || convertedStyle.currency )
		? `.wpmozo-bna-pricing-table-pricing{
				${attributes.pricealign ? `text-align: ${attributes.pricealign};` : ''}
				${convertedStyle.currency || ''}
		  }`
		: ''
	);
	
	normalcss.push( attributes.currencyColor ? `.wpmozo-bna-pricing-table-currency-symbol{ color: ${attributes.currencyColor}; }` : '' );

	normalcss.push(
		( attributes.periodColor || convertedStyle.price )
		? `.wpmozo-bna-pricing-table-price{
				${attributes.periodColor ? `color: ${attributes.periodColor};` : ''}
				${convertedStyle.price || ''}
		  }`
		: ''
	);

	normalcss.push(
		( attributes.periodColor || convertedStyle.period )
		? `.wpmozo-bna-pricing-table-period{
				${attributes.periodColor ? `color: ${attributes.periodColor};` : ''}
				${convertedStyle.period || ''}
		  }`
		: ''
	);

	normalcss.push(
		( attributes.featuresColor || convertedStyle.features )
		? `.wpmozo-bna-pricing-table-feature-text{
				${attributes.featuresColor ? `color: ${attributes.featuresColor};` : ''}
				${convertedStyle.features || ''}
		  }`
		: ''
	);

	normalcss.push(
		( attributes.featuresBackground || attributes.feturesAlign || convertedStyle.featuresDimensions )
		? `.wpmozo-bna-pricing-table-features{
				${attributes.featuresBackground ? `background-color: ${attributes.featuresBackground};` : ''}
				${attributes.feturesAlign ? `text-align: ${attributes.feturesAlign};` : ''}
				${convertedStyle.featuresDimensions || ''}
		  }`
		: ''
	);
	
	normalcss.push( attributes.feturesAlign ? `.wpmozo-bna-pricing-table-features .wpmozo-bna-pricing-table-features-list{ justify-content: ${attributes.feturesAlign}; }` : '' );

	normalcss.push(
		( attributes.featuresIconsColor || attributes.featuresIconsSpacing )
		? `.wpmozo-bna-pricing-table-feature-icon{
				${attributes.featuresIconsColor ? `color: ${attributes.featuresIconsColor};` : ''}
				${attributes.featuresIconsSpacing ? `margin-right: ${attributes.featuresIconsSpacing};` : ''}
		  }`
		: ''
	);

	normalcss.push( attributes.buttonAlign ? `.wpmozo-bna-pricing-table-button-wrapper { text-align: ${attributes.buttonAlign}; }` : '' );

	normalcss.push(
		`.wpmozo-bna-button{
				${attributes.buttonTextColor ? `color: ${attributes.buttonTextColor};` : ''}
				${attributes.buttonTextBackground ? `background-color: ${attributes.buttonTextBackground};` : ''}
				${convertedStyle.borderDimensions || ''}
				${convertedStyle.button || ''}
				transition: all 300ms;
		  }`
	);

	hovercss.push(
		( attributes.buttonTextHoverColor ||
		attributes.buttonTextHoverBackground ||
		attributes.borderSelectionHover ||
		attributes.borderWidthHover ||
		attributes.borderRadiusHover ||
		attributes.borderHoverColor )
		? `.wpmozo-bna-button:hover${isEditor('.wpmozo-bna-button')}{
				${attributes.buttonTextHoverColor ? `color: ${attributes.buttonTextHoverColor};` : ''}
				${attributes.buttonTextHoverBackground ? `background-color: ${attributes.buttonTextHoverBackground};` : ''}
				${convertedStyle.buttonHover || ''}
		  }`
		: ''
	);

	normalcss.push( attributes.iconTextColor ? `.wpmozo-bna-button-icon{ color: ${attributes.iconTextColor}; }` : '' );
	hovercss.push( attributes.iconTextHoverColor ? `.wpmozo-bna-button:hover .wpmozo-bna-button-icon${isEditor('.wpmozo-bna-button .wpmozo-bna-button-icon')}{ color: ${attributes.iconTextHoverColor};}`: '' );

	normalcss.push( buttonFontSize ? `.wpmozo-bna-pricing-table-button-wrapper .wpmozo-bna-button{ font-size: ${buttonFontSize}; }` : '' );

	normalcss.push( attributes.featuresIconFontSize ? `.wpmozo-bna-pricing-table-feature-icon{ font-size: ${featuresIconFontSize}; }` : '' );

	normalcss.push( attributes.featuresSpacing ? `.wpmozo-bna-pricing-table-features-list{ padding: ${size( attributes.featuresSpacing )} 0; }` : '' );

	normalcss.push( attributes.featuresMargin ? `.wpmozo-bna-pricing-table-features div{ margin: ${size( attributes.featuresMargin )} 0; }` : '' );

	const hasStyles = normalcss.some(Boolean) || hovercss.some(Boolean);
	
	let styles = hasStyles ? `#block-${attributes.ID}{${normalcss.filter(Boolean).join('\n')} ${hovercss.filter(Boolean).join('\n')}}` : '';
	
	styles += cssExtras.some(Boolean) ? cssExtras.filter(Boolean).join('\n') : '';
	styles = styles.replace(/\s+/g, ' ')
	.replace(/\s*{\s*/g, '{')
	.replace(/\s*}\s*/g, '}')
	.replace(/\s*:\s*/g, ':')
	.replace(/\s*;\s*/g, ';')
	.replace(/\s*,\s*/g, ',')    
	.trim();

	return styles;
};

export default generateDynamicStyle;