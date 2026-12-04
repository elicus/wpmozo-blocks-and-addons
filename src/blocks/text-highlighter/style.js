import { convertInlineStyleStr } from '../../common/utils.js';

const generateDynamicStyle = ({ attributes, clientId, isEdit }) => {
	const { iconFontSize, separatorColor } = attributes,
		parent = '#block-' + clientId,
		toConvertStyles = [
			'title',
			'global',
			'pre',
			'main',
			'post'
		];
	let convertedStyle = convertInlineStyleStr(toConvertStyles, attributes);

	// Sizes: a number keeps px (same CSS as before); a "0.1em"-style string from the unit control is used as it is.
	const size = ( value ) => ( 'string' === typeof value ? value : `${ value }px` );

	let normalcss = [],
	hovercss = [],
	cssExtras = [];
	const isEditor = (selector) => {return isEdit ? `,&.is_hover ${selector}` : ''};

	normalcss.push(
		( attributes.globalTextColor || attributes.globalTextAlignment || convertedStyle.global )
		? `.wpmozo-bna-text-highlighter-wrapper{
				${attributes.globalTextColor ? `color: ${attributes.globalTextColor};` : ''}
				${attributes.globalTextAlignment ? `text-align: ${attributes.globalTextAlignment};` : ''}
				${convertedStyle.global || ''}
			}`
		: ''
	);
	hovercss.push( attributes.globalTextHoverColor? `.wpmozo-bna-text-highlighter-wrapper:hover${isEditor('.wpmozo-bna-text-highlighter-wrapper')} { color: ${attributes.globalTextHoverColor};}` : '' );

	// With "Wrap in heading tag", the theme styles the heading itself (colour, font size, font family),
	// which beats the global text settings the heading would inherit from the wrapper. So the heading
	// gets the selected colours directly, and inherits each global typography value that is set
	// (inherit rather than a copy, so an em or % font size is not applied twice).
	if ( attributes.wrapInHeadingTag ) {
		const headingTypography = ( convertedStyle.global || '' ).replace( /([a-z-]+)\s*:[^;]*;/g, '$1: inherit;' );
		normalcss.push(
			( attributes.globalTextColor || headingTypography )
			? `.wpmozo-bna-text-highlighter-title{
					${attributes.globalTextColor ? `color: ${attributes.globalTextColor};` : ''}
					${headingTypography}
				}`
			: ''
		);
		hovercss.push( attributes.globalTextHoverColor ? `.wpmozo-bna-text-highlighter-wrapper:hover .wpmozo-bna-text-highlighter-title${isEditor('.wpmozo-bna-text-highlighter-wrapper .wpmozo-bna-text-highlighter-title')} { color: ${attributes.globalTextHoverColor};}` : '' );
	}

	normalcss.push(
		( attributes.preTextColor || convertedStyle.pre )
		? `.wpmozo-bna-text-highlighter-pre-inner-wrapper{
				${attributes.preTextColor ? `color: ${attributes.preTextColor};` : ''}
				${convertedStyle.pre || ''}
			}`
		: ''
	);
	hovercss.push( attributes.preTextHoverColor ? `.wpmozo-bna-text-highlighter-pre-inner-wrapper:hover${isEditor('.wpmozo-bna-text-highlighter-pre-inner-wrapper')} { color: ${attributes.preTextHoverColor};}` : '' );

	normalcss.push(
		( attributes.mainTextColor || convertedStyle.main )
		? `.wpmozo-bna-text-highlighted-content{
				${attributes.mainTextColor ? `color: ${attributes.mainTextColor};` : ''}
				${convertedStyle.main || ''}
			}`
		: ''
	);
	hovercss.push( attributes.mainTextHoverColor ? `.wpmozo-bna-text-highlighted-content:hover${isEditor('.wpmozo-bna-text-highlighted-content')} { color: ${attributes.mainTextHoverColor};}` : '' );

	normalcss.push(
		( attributes.postTextColor || convertedStyle.post )
		? `.wpmozo-bna-text-highlighter-post-inner-wrapper{
				${attributes.postTextColor ? `color: ${attributes.postTextColor};` : ''}
				${convertedStyle.post || ''}
			}`
		: ''
	);
	hovercss.push( attributes.postTextHoverColor ? `.wpmozo-bna-text-highlighter-post-inner-wrapper:hover${isEditor('.wpmozo-bna-text-highlighter-post-inner-wrapper')} { color: ${attributes.postTextHoverColor};}` : '' );

	normalcss.push(
		( attributes.highlighterColor || attributes.stockWidth || attributes.stockPaintAnimationDelay || attributes.strokePaintAnimationDuration )
		? `.wpmozo-bna-text-highlighter-inner-wrapper svg path {
				${attributes.highlighterColor ? `stroke: ${attributes.highlighterColor};` : ''}
				${attributes.stockWidth ? `stroke-width: ${size( attributes.stockWidth )};` : ''}
				${attributes.stockPaintAnimationDelay ? `animation-delay: ${attributes.stockPaintAnimationDelay}s;` : ''}
				${attributes.strokePaintAnimationDuration ? `animation-duration: ${attributes.strokePaintAnimationDuration}s;` : ''}
			}`
		: ''
	);
	hovercss.push(
		( attributes.highlighterHoverColor || attributes.stockWidthHover )
		? `.wpmozo-bna-text-highlighter-wrapper:hover svg path${isEditor('.wpmozo-bna-text-highlighter-wrapper svg path')} {
				${attributes.highlighterHoverColor ? `stroke: ${attributes.highlighterHoverColor};` : ''}
				${attributes.stockWidthHover ? `stroke-width: ${size( attributes.stockWidthHover )};` : ''}
			}`
		: ''
	);

	if ( attributes.customPositionForHighlighter ) {
		normalcss.push(
			( attributes.customVerticalPosition || attributes.customHorizontalPosition )
			? `.wpmozo-bna-text-highlighter .wpmozo-bna-text-highlighter-wrapper.wpmozo-highlight-curly_line svg,
				.wpmozo-bna-text-highlighter .wpmozo-bna-text-highlighter-wrapper.wpmozo-highlight-double_underline svg,
				.wpmozo-bna-text-highlighter .wpmozo-bna-text-highlighter-wrapper.wpmozo-highlight-underline svg,
				.wpmozo-bna-text-highlighter .wpmozo-bna-text-highlighter-wrapper.wpmozo-highlight-zig_zag svg,
				.wpmozo-bna-text-highlighter .wpmozo-bna-text-highlighter-wrapper.wpmozo-highlight-diagonal svg,
				.wpmozo-bna-text-highlighter .wpmozo-bna-text-highlighter-wrapper.wpmozo-highlight-circle svg,
				.wpmozo-bna-text-highlighter .wpmozo-bna-text-highlighter-wrapper.wpmozo-highlight-cross svg {
					${attributes.customVerticalPosition ? `top: ${attributes.customVerticalPosition}px;` : ''}
					${attributes.customHorizontalPosition ? `left: ${attributes.customHorizontalPosition}px;` : ''}
				}`
			: ''
		);
	}

	const hasStyles = normalcss.some(Boolean) || hovercss.some(Boolean);
	
	let styles = hasStyles ? `#block-${attributes.ID} {${normalcss.filter(Boolean).join('\n')} ${hovercss.filter(Boolean).join('\n')}}` : '';
	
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