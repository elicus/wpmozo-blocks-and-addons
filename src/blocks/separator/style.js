import { convertInlineStyleStr } from '../../common/utils.js';

const generateDynamicStyle = ({ attributes, clientId, isEdit }) => {
	const toConvertStyles = [
    	'textNormal',
    	'textHover',
    	'content',
    	'layout'
    ];
    let convertedStyle = convertInlineStyleStr( toConvertStyles, attributes );

	// Sizes: a number keeps px (same CSS as before); a "2em"-style string from the unit control is used as it is.
	// An empty string falls back to the old output too.
	const isUnitStr = ( value ) => 'string' === typeof value && '' !== value;
	const size = ( value ) => ( isUnitStr( value ) ? value : `${ value }px` );
	// Hexagon wrapper width: icon size + icon size / 1.15.
	const hexWidth = ( value ) => ( isUnitStr( value ) ? `calc(${ value } + ${ value } / 1.15)` : `calc(${ value }px + ${ value / 1.15 }px)` );
	let normalcss = [],
	hovercss = [],
	cssExtras = [];
	const isEditor = (selector) => {return isEdit ? `,&.is_hover ${selector}` : ''};

	normalcss.push(`.wpmozo-bna-text-wrapper {
				${attributes.textNormalColor ? `color: ${attributes.textNormalColor};` : ''}
				${convertedStyle.textNormal || ''}
				transition: all 300ms;
			}`);
	hovercss.push(
		( attributes.textHoverColor || convertedStyle.textHover ) 
		? `.wpmozo-bna-text-wrapper:hover${isEditor('.wpmozo-bna-text-wrapper')} {
				${attributes.textHoverColor ? `color: ${attributes.textHoverColor};` : ''}
				${convertedStyle.textHover || ''}
			}`
		: ''
	);

	if ( 'line' === attributes.separatorType ) {

		normalcss.push(
			( attributes.separatorThickness || attributes.lineStyle ) 
			? `.wpmozo-bna-line {
					${attributes.separatorThickness ? `border-top-width: ${size( attributes.separatorThickness )};` : ''}
					${attributes.lineStyle ? `border-top-style: ${attributes.lineStyle};` : ''}
				}`
			: ''
		);

		// A gradient (solid lines only) draws the line whenever one is set. It used to need an empty
		// colour, but the colour defaults to #2b87da, so after a reload the gradient was dropped.
		const lineGradient = 'solid' === attributes.lineStyle && attributes.separatorGradient;
		if ( ( 'solid' === attributes.lineStyle && undefined === attributes.separatorColor ) || lineGradient ) {
			normalcss.push(
				( attributes.separatorThickness || attributes.separatorGradient || attributes.lineStyle ) 
				? `.wpmozo-bna-line {
						${attributes.separatorThickness ? `border-top-width: ${size( attributes.separatorThickness )};` : ''}
						${attributes.lineStyle ? `border-top-style: ${attributes.lineStyle};` : ''}
						${attributes.separatorGradient ? `border-image-slice: 1; border-image-source: ${attributes.separatorGradient};` : ''}
					}`
				: ''
			);
		}

		
		normalcss.push(attributes.separatorColor && ! lineGradient ? `.wpmozo-bna-line { border-top-color: ${attributes.separatorColor }; }` : '');

		if ( 'iconSeparator' === attributes.lineUseWith ) {
			normalcss.push(attributes.iconColor ? `.wpmozo-bna-icon-wrapper i { color: ${attributes.iconColor}; }` : '');

			if ( true === attributes.enableIconFontSize && true === attributes.styleIcon ) {
				if ( 'hexagon' === attributes.iconShape ) {
					if ( true === attributes.enableShapeBorder ) {
						normalcss.push(attributes.shapeBorderColor ? `.wpmozo-bna-icon-wrapper .hexagon.wpmozo-bna-border-hex { box-shadow: inset 2px 0px 0px 0px ${attributes.shapeBorderColor}, inset -2px 0px 0px 0px ${attributes.shapeBorderColor}; }` : '');

						normalcss.push(`
							.wpmozo-bna-icon-wrapper .hexagon.wpmozo-bna-border-hex:after {
								${attributes.shapeBorderColor ? `
								border-right: 2px solid ${attributes.shapeBorderColor};
								border-bottom: 2px solid ${attributes.shapeBorderColor};` : '' }
								transform: rotate(45deg) skew(-15.8deg, -15.8deg) translate(72%, 27%);
								width: 55%;
								height: 100%;
							}
							.wpmozo-bna-icon-wrapper .hexagon.wpmozo-bna-border-hex:before {
								${attributes.shapeBorderColor ? `
								border-top: 2px solid ${attributes.shapeBorderColor};
								border-left: 2px solid ${attributes.shapeBorderColor};` : '' }
								transform: rotate(45deg) skew(-15.8deg, -15.8deg) translate(-27%, -72%);
								width: 55%;
								height: 100%;
							}
						`);
					} else {
						normalcss.push(`
						.wpmozo-bna-icon-wrapper .hexagon:after {
							transform: rotate(45deg) skew(-16deg, -16deg) translate(72%, 27%);
							width: 55%;
						}
						.wpmozo-bna-icon-wrapper .hexagon:before {
							transform: rotate(45deg) skew(-16deg, -16deg) translate(-27%, -72%);
							width: 55%;
						}`);
					}

					normalcss.push(attributes.iconFontSize ? `.wpmozo-bna-icon-wrapper { width: ${hexWidth( attributes.iconFontSize )}; } .wpmozo-bna-icon-wrapper i { font-size: ${size( attributes.iconFontSize )}; }` : '' );
					
					normalcss.push(attributes.shapeBackground ? `.wpmozo-bna-icon-wrapper .hexagon, .wpmozo-bna-icon-wrapper .hexagon:before, .wpmozo-bna-icon-wrapper .hexagon:after { background-color: ${attributes.shapeBackground}; }` : '');
				} else {
					if (true === attributes.enableShapeBorder) {
						normalcss.push(
							( attributes.shapeBorderColor || attributes.iconFontSize ) 
							? `.wpmozo-bna-icon-wrapper i {
									${attributes.shapeBorderColor ? `border: 2px solid ${attributes.shapeBorderColor};` : ''}
									${attributes.iconFontSize ? `font-size: ${size( attributes.iconFontSize )};` : ''}
								}`
							: ''
						);
					}

					normalcss.push(
						( attributes.iconFontSize || attributes.shapeBackground ) 
						? `.wpmozo-bna-icon-wrapper i {
								${attributes.iconFontSize ? `font-size: ${size( attributes.iconFontSize )};` : ''}
								${attributes.shapeBackground ? `background-color: ${attributes.shapeBackground};` : ''}
							}`
						: ''
					);
				}
			} else if ( true === attributes.enableIconFontSize && true !== attributes.styleIcon ) {
				normalcss.push(attributes.iconFontSize ? `.wpmozo-bna-icon-wrapper i { font-size: ${size( attributes.iconFontSize )}; }` : '' );
			} else if ( true !== attributes.enableIconFontSize && true === attributes.styleIcon ) {
				if ( 'hexagon' === attributes.iconShape ) {
					if ( true === attributes.enableShapeBorder ) {
						normalcss.push(
							`.wpmozo-bna-icon-wrapper .hexagon.wpmozo-bna-border-hex {
								${(attributes.shapeBorderColor) ? `
								border-left: 2px solid ${attributes.shapeBorderColor};
								border-right: 2px solid ${attributes.shapeBorderColor};` : '' }
							}
							.wpmozo-bna-icon-wrapper .hexagon.wpmozo-bna-border-hex:after {
								${(attributes.shapeBorderColor) ? `
								border-right: 2px solid ${attributes.shapeBorderColor};
								border-bottom: 2px solid ${attributes.shapeBorderColor};` : '' }
								transform: rotate(45deg) skew(-13deg, -13deg) translate(57%, 19%);
								width: calc(55% + 4px);
								height: calc(100% + 4px);
							}
							.wpmozo-bna-icon-wrapper .hexagon.wpmozo-bna-border-hex:before {
								${(attributes.shapeBorderColor) ? `
								border-top: 2px solid ${attributes.shapeBorderColor};
							border-left: 2px solid ${attributes.shapeBorderColor};` : '' }
								transform: rotate(45deg) skew(-13deg, -13deg) translate(-28%, -65%);
								width: calc(55% + 4px);
								height: calc(100% + 4px);
							}`
						);
					} else {
						normalcss.push(`.wpmozo-bna-icon-wrapper .hexagon:before {
							transform: rotate(45deg) skew(-16deg, -16deg) translate(-27%, -72%);
							width: 55%;
						}
						.wpmozo-bna-icon-wrapper .hexagon:after {
							transform: rotate(45deg) skew(-16deg, -16deg) translate(72%, 27%);
							width: 55%;
						}`);
					}

					normalcss.push(`
					.wpmozo-bna-icon-wrapper {
						width: 72px;
					}
					${attributes.shapeBackground ? `.wpmozo-bna-icon-wrapper .hexagon,
					.wpmozo-bna-icon-wrapper .hexagon:before,
					.wpmozo-bna-icon-wrapper .hexagon:after {
						background-color: ${attributes.shapeBackground};
					}` : '' }`);
				} else {
					if ( true === attributes.enableShapeBorder ) {
						normalcss.push(attributes.shapeBorderColor ? `.wpmozo-bna-icon-wrapper .wpmozo-bna-icon-square.wpmozo-bna-icon-shape-border,
						.wpmozo-bna-icon-wrapper .wpmozo-bna-icon-circle.wpmozo-bna-icon-shape-border {
							border: 2px solid ${attributes.shapeBorderColor};
						}` : '');
					}

					normalcss.push(attributes.shapeBackground ? `.wpmozo-bna-icon-wrapper .wpmozo-bna-icon-square,
					.wpmozo-bna-icon-wrapper .wpmozo-bna-icon-circle {
						background-color: ` + attributes.shapeBackground + `;
					}` : '' );
				}
			}
		}

		if ( 'imageSeparator' === attributes.lineUseWith ) {
			normalcss.push(attributes.imageWidth ? `.wpmozo-bna-separator-image {
				width: ${size( attributes.imageWidth )};
			}` : '' );
		}
	}

	if ( 'shadow' === attributes.separatorType ) {
		normalcss.push(
			( attributes.separatorThickness || attributes.separatorColor ) 
			? `.wpmozo-bna-shadow { 
					${attributes.separatorThickness ? `height: ${size( attributes.separatorThickness )};` : ''} 
					${attributes.separatorColor ? `background: radial-gradient(ellipse at 50% -50%, ${attributes.separatorColor} 0%, rgba(0, 0, 0, 0) 75%), repeat scroll;` : ''} 
				}`
			: ''
		);
		normalcss.push( attributes.contentAlign ? ` .wpmozo-bna-interactive-image-card-content { text-align: ` + attributes.contentAlign + `; }`: '' );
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