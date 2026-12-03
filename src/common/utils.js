// src/utils.js
import {__} from '@wordpress/i18n';
import { useEffect } from '@wordpress/element';
import { useSelect } from '@wordpress/data';
export function wpmozo_is_empty(value) {
	return (
		value === '' ||
		typeof value === 'undefined' ||
		value === null ||
		value === false ||
		(typeof value === 'object' && !Array.isArray(value) && Object.keys(value).length === 0) ||
		(Array.isArray(value) && value.length === 0)
	);
}

export function wpmozo_parse_style(property, style) {
	return !wpmozo_is_empty(style) ? `${property}: ${style};` : '';
}

export function wpmozo_get_styleAtts(attributes, stylesKeys) {
	const stylesTypes = {
		Font: '',
		FontSize: '',
		FontAppearance: {fontStyle: '', fontWeight: ''},
		LetterSpacing: '',
		Decoration: '',
		LetterCase: '',
		LineHeight: '',
		text: '',
		background: '',
		borderRadius: '',
		border: [],
		padding: '',
		margin: '',
		position: '',
		width: '',
		height: '',
	};

	let StyleAtts = {};
	for (const styleType in stylesTypes) {
		if (attributes.hasOwnProperty(stylesKeys + styleType)) {
			StyleAtts[styleType] = attributes[stylesKeys + styleType];
		}
	}
	return StyleAtts;
}

export function convertVarStyle(options = {}) {
	const spacing = {...options};
	for (const type in spacing) {
		const value = spacing[type];
		if (typeof value !== 'undefined' && value !== '' && value.startsWith('var:')) {
			spacing[type] = value.replace('var:', 'var(--wp--').replace(/\|/g, '--') + ')';
		}
	}
	return spacing;
}

export function convertInlineStyle(options = {}, atts = {}) {
	let style = '';

	const append = (prop, value) => {
		if (typeof value !== 'undefined' && value !== '') style += `${prop}: ${value};`;
	};

	append('font-family', options.Font);
	append('font-size', options.FontSize);
	append('letter-spacing', options.LetterSpacing);
	append('text-decoration', options.Decoration);
	append('text-transform', options.LetterCase);
	append('line-height', options.LineHeight);
	append('color', options.text);
	append('background', options.background);
	append('width', options.width);
	append('height', options.height);

	if (options.FontAppearance) {
		append('font-style', options.FontAppearance.fontStyle);
		append('font-weight', options.FontAppearance.fontWeight);
	}

	if (options.border) {
		if (options.border.width) {
			let str = options.border.width;
			str += ` ${options.border.style || 'solid'}`;
			if (options.border.color) str += ` ${options.border.color}`;
			append('border', str);
		}

		if (options.border.top || options.border.bottom || options.border.left || options.border.right) {
			for (const border in options.border) {
				for (const item in options.border[border]) {
					append(`border-${border}-${item}`, options.border[border][item]);
				}
				if (!options.border[border].hasOwnProperty('style')) {
					append(`border-${border}-style`, 'solid');
				}
			}
		}
	}

	if (options.borderRadius) {
		append('border-top-left-radius', options.borderRadius.topLeft);
		append('border-top-right-radius', options.borderRadius.topRight);
		append('border-bottom-left-radius', options.borderRadius.bottomLeft);
		append('border-bottom-right-radius', options.borderRadius.bottomRight);

		if (typeof options.borderRadius.topLeft === 'undefined') {
			append('border-radius', options.borderRadius);
		}
	}

	const handleSpacing = (prop, obj) => {
		const spacing = convertVarStyle(obj);
		for (const key in obj) {
			if (spacing[key]) append(`${prop}-${key}`, spacing[key]);
		}
	};

	if (options.padding) handleSpacing('padding', options.padding);
	if (options.margin) handleSpacing('margin', options.margin);

	if (options.position) {
		const spacing = convertVarStyle(options.position);
		for (const pos in options.position) {
			if (spacing[pos]) append(pos, spacing[pos]);
		}
		if (spacing.top && !spacing.bottom) append('bottom', 'auto');
		if (spacing.bottom && !spacing.top) append('top', 'auto');
		if (spacing.right && !spacing.left) append('left', 'auto');
		if (spacing.left && !spacing.right) append('right', 'auto');
		append('position', 'absolute');
	}

	return style;
}

export function convertInlineStyleStr(options, attributes) {
	const styleStr = {};
	options.forEach(opt => {
		const styleAttr = wpmozo_get_styleAtts(attributes, opt);
		styleStr[opt] = convertInlineStyle(styleAttr, attributes);
	});
	return styleStr;
}

export function wpmozo_generate_style(styles) {
	return styles.map(({style: styleObject, selector, additional = ''}) => {
		let singleStyle = '';
		for (const styleProp in styleObject) {
			const styleValue = styleObject[styleProp];
			let style = '';

			if (typeof styleValue === 'object' && styleValue.value !== undefined) {
				style = wpmozo_is_empty(styleValue.value)
					? ''
					: `${styleProp}: ${styleValue.prefix || ''}${styleValue.value}${styleValue.suffix || ''};`;
			} else {
				style = wpmozo_parse_style(styleProp, styleValue);
			}

			if (!wpmozo_is_empty(style)) singleStyle += style;
		}
		return !wpmozo_is_empty(singleStyle)
			? `${selector}{${singleStyle}${additional}}`
			: '';
	}).join('');
}

export function extractCssByClass() {
	let extractedCSS = '';
	const editorIfram = jQuery('body').find('[name="editor-canvas"]').contents();
	const styleEl = editorIfram.length > 0
		? jQuery(editorIfram).find('.wpmozo-dynamic-style')
		: jQuery('.wpmozo-dynamic-style');

	styleEl.each((key, el) => {
		const css = jQuery(el).html(),
			ID = jQuery(el).data('id'),
			clientId = jQuery(el).data('client-id'),
			minifiedCss = minifyCSS(css),
			regExp = new RegExp(`block-${clientId}`, "gi");

		extractedCSS += minifiedCss.replace(regExp, `block-${ID}`);
	});

	return extractedCSS;
}

/**
 * Minify generated block CSS to a single line and drop empty rules.
 *
 * - Quoted strings (e.g. `content: ' > '`) are kept as written.
 * - Whitespace before `:` is kept, so a descendant pseudo-class selector such as
 *   `.title :is(h1, h2)` keeps its meaning; whitespace after `:` is removed.
 * - Empty rules (`sel{}`), including nested or @media rules left empty, are removed.
 * Mirrors Mozo_Bna_Pro_Block_Helpers::minify_css() in the pro plugin.
 *
 * @param {string} css CSS to minify.
 * @return {string} Minified CSS.
 */
export function minifyCSS(css) {
	if ( typeof css !== 'string' || '' === css ) {
		return '';
	}

	const strings = [];
	let out = css
		.replace(/\/\*[\s\S]*?\*\//g, '')
		.replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'/g, (match) => {
			strings.push(match);
			return `\u0000${strings.length - 1}\u0000`;
		})
		.replace(/\s+/g, ' ')
		.replace(/\s*([{};,])\s*/g, '$1')
		.replace(/:\s+/g, ':')
		.replace(/;+/g, ';')
		.replace(/;}/g, '}');

	let previous;
	do {
		previous = out;
		out = out.replace(/(^|[{};])[^{};]*\{\}/g, '$1');
	} while ( out !== previous );

	return out
		.replace(/\u0000(\d+)\u0000/g, (match, index) => strings[index])
		.trim();
}

export function getIdByClientid(clientId) {
	if (wpmozo_is_empty(clientId)) return '';
	const clientIdArr = clientId.split('-');
	return clientIdArr[4] || '';
}

export function getMainEl(clientId) {
	const editorIfram = jQuery('body').find('[name="editor-canvas"]').contents();
	const mainFromIfram = editorIfram.find('body').find(`#block-${clientId}`);
	const mainFromBody = jQuery('body').find(`#block-${clientId}`);
	return mainFromIfram.length > 0 ? mainFromIfram : mainFromBody;
}

export function WpmozoGetImageSizeAttributes(image, size) {
	const url = get(image, ['media_details', 'sizes', size, 'source_url']);

	if (url) {
		return {height: undefined, sizeSlug: size, url, width: undefined};
	}

	return {};
}

export const headingLevelsList = [
	{
		label: __('H1', 'wpmozo-blocks-and-addons'),
		value: 'h1'
	},
	{
		label: __('H2', 'wpmozo-blocks-and-addons'),
		value: 'h2'
	},
	{
		label: __('H3', 'wpmozo-blocks-and-addons'),
		value: 'h3'
	},
	{
		label: __('H4', 'wpmozo-blocks-and-addons'),
		value: 'h4'
	},
	{
		label: __('H5', 'wpmozo-blocks-and-addons'),
		value: 'h5'
	},
	{
		label: __('H6', 'wpmozo-blocks-and-addons'),
		value: 'h6'
	}
];

export const inspectorPanelTabs = ({showGeneral = true, showDesign = true, showAdvanced = true} = {}) => {
	const tabs = [];
	if (showGeneral) {
		tabs.push({
			name: 'general',
			title: __('General', 'wpmozo-blocks-and-addons'),
			className: 'wpmozo-inspector-tab-general',
		});
	}

	if (showDesign) {
		tabs.push({
			name: 'design',
			title: __('Design', 'wpmozo-blocks-and-addons'),
			className: 'wpmozo-inspector-tab-design',
		});
	}

	if (showAdvanced) {
		tabs.push({
			name: 'advanced',
			title: __('Advanced', 'wpmozo-blocks-and-addons'),
			className: 'wpmozo-inspector-tab-advanced',
		});
	}

	return tabs;
};

/**
 * Strip all HTML tags from a string.
 */
function wpmozoStripTags( html ) {
	return html.replace( /<[^>]*>/g, '' );
}

/**
 * Count text based on type.
 *
 * @param {string} text
 * @param {'words'|'characters_excluding_spaces'|'characters_including_spaces'} countType
 * @returns {number}
 */
function countText( text, countType = 'words' ) {
	switch (countType) {
		case 'characters_excluding_spaces':
			return text.replace(/\s+/g, '').length;
		case 'characters_including_spaces':
			return text.length;
		case 'words':
		default:
			return wpmozoStripTags(text).trim().split(/\s+/).filter(Boolean).length;
	}
}

/**
 * Trim characters based on type.
 *
 * @param {string} text
 * @param {number} maxLength
 * @param {'characters_excluding_spaces'|'characters_including_spaces'|'words'} countType
 * @returns {string}
 */
function trimCharacters( text, maxLength, countType = 'words' ) {
	const pureText = wpmozoStripTags( text );

	if ( countType === 'characters_including_spaces' ) {
		return pureText.substring( 0, maxLength );
	}

	if ( countType === 'characters_excluding_spaces' ) {
		let trimmed = '';
		let count   = 0;
		for ( const ch of pureText ) {
			if ( ch !== ' ' ) count++;
			if ( count > maxLength ) break;
			trimmed += ch;
		}
		return trimmed;
	}

	// Default: trim by words
	return pureText.split(/\s+/).slice( 0, maxLength ).join(' ');
}

/**
 * Truncate content similar to PHP `truncate_content`.
 *
 * @param {string} content
 * @param {number} length
 * @param {string} endWith
 * @param {'characters_excluding_spaces'|'characters_including_spaces'|'words'} countType
 * @returns {string}
 */
function truncateContent( content, length = 100, endWith = '...', countType = '' ) {
	countType = ( '' !== countType ) ? countType : wpmozo_bna_editor_object.wordCountType;
	const wordCount = countText( content, countType );

	if ( wordCount <= length ) {
		return content;
	}
	if ( countType === 'words' ) {
		return trimCharacters( content, length, 'words' ) + endWith;
	}

	return trimCharacters( content, length, countType ) + endWith;
}

const STYLE_TAG_ID = 'wpmozo-dynamic-styles';

export function addDynamicCSS(id, css, blockId) {
    if (typeof document === 'undefined') return;
    let mainEl = getMainEl(blockId);
    if (!mainEl || !mainEl.length) return;
    let mainDoc = mainEl[0].ownerDocument;
    let styleTag = mainDoc.getElementById(STYLE_TAG_ID);

    if (!styleTag) {
        styleTag = mainDoc.createElement('style');
        styleTag.id = STYLE_TAG_ID;
        mainDoc.head.appendChild(styleTag);
    }

    const existing = styleTag.innerHTML;
    const escapedId = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

    // Normal block regex: "body .wpmozo-wrap-XXX#block-XXX { ... }"
    const normalRegex = new RegExp(
        `body\\s+\\.${escapedId}#block-[^\\s:{]+\\s*\\{[^}]*\\}`,
        'g'
    );

    // Hover block regex: "body .wpmozo-wrap-XXX#block-XXX:hover, body ...is_hover { ... }"
    const hoverRegex = new RegExp(
        `body\\s+\\.${escapedId}#block-[^\\s:{]+:hover[\\s\\S]*?\\}`,
        'g'
    );

    const newNormalMatch = css.match(
        new RegExp(`body\\s+\\.${escapedId}#block-[^\\s:{]+\\s*\\{[^}]*\\}`)
    );
    const newHoverMatch = css.match(
        new RegExp(`body\\s+\\.${escapedId}#block-[^\\s:{]+:hover[\\s\\S]*?\\}`)
    );

    let updated = existing;

    if (normalRegex.test(updated)) {
        updated = updated.replace(normalRegex, newNormalMatch ? newNormalMatch[0] : '');
    } else if (newNormalMatch) {
        updated += newNormalMatch[0];
    }

    hoverRegex.lastIndex = 0;
    if (hoverRegex.test(updated)) {
        updated = updated.replace(hoverRegex, newHoverMatch ? newHoverMatch[0] : '');
    } else if (newHoverMatch) {
        updated += newHoverMatch[0];
    }

    styleTag.innerHTML = updated;
}

/**
 * Build a `box-shadow` declaration from a { x, y, blur, spread, color, inset } object.
 * Returns '' when no colour is set.
 */
export function wpmozo_get_box_shadow( shadow ) {
	if ( ! shadow || wpmozo_is_empty( shadow.color ) ) {
		return '';
	}
	const parts = [
		shadow.inset ? 'inset' : '',
		shadow.x || '0px',
		shadow.y || '0px',
		shadow.blur || '0px',
		shadow.spread || '0px',
		shadow.color,
	].filter( Boolean );
	return `box-shadow:${ parts.join( ' ' ) };`;
}

/**
 * Transform functions in output order, with the value that leaves the element unchanged.
 */
const TRANSFORM_AXES = [
	[ 'scaleX', 'scale', 'X', '1' ],
	[ 'scaleY', 'scale', 'Y', '1' ],
	[ 'rotateX', 'rotate', 'X', '0deg' ],
	[ 'rotateY', 'rotate', 'Y', '0deg' ],
	[ 'rotateZ', 'rotate', 'Z', '0deg' ],
	[ 'translateX', 'translate', 'X', '0px' ],
	[ 'translateY', 'translate', 'Y', '0px' ],
	[ 'skewX', 'skew', 'X', '0deg' ],
	[ 'skewY', 'skew', 'Y', '0deg' ],
];

/**
 * Normal and Hover `transform` / `transform-origin` declarations.
 *
 * `transform` is one CSS property, so the Hover rule replaces the whole Normal value. An empty Hover axis
 * therefore uses the Normal value, and a function only set in Hover gets its identity value in Normal,
 * so both lists have the same functions and the transition animates each one.
 * Mirrored in pro (src/common/common-settings/style.js, Mozo_BNA_Pro_Common_Settings::transform_pair()).
 *
 * @param {Object} normal { scale, rotate, translate, skew, origin } Normal values ({ X, Y[, Z] } each).
 * @param {Object} hover  Same shape, Hover values.
 * @return {{normal: string, hover: string}} Declarations ('' when not set).
 */
export function wpmozo_get_transform_pair( normal = {}, hover = {} ) {
	const value = ( group, set, axis ) => {
		const v = set?.[ group ]?.[ axis ];
		return wpmozo_is_empty( v ) ? '' : String( v );
	};
	const hasHover = TRANSFORM_AXES.some( ( [ , group, axis ] ) => value( group, hover, axis ) );

	const normalParts = [];
	const hoverParts = [];
	TRANSFORM_AXES.forEach( ( [ fn, group, axis, identity ] ) => {
		const n = value( group, normal, axis );
		const h = value( group, hover, axis );
		if ( n ) {
			normalParts.push( `${ fn }(${ n })` );
		} else if ( h ) {
			normalParts.push( `${ fn }(${ identity })` );
		}
		if ( hasHover && ( h || n ) ) {
			hoverParts.push( `${ fn }(${ h || n })` );
		}
	} );

	const nx = value( 'origin', normal, 'X' );
	const ny = value( 'origin', normal, 'Y' );
	const hx = value( 'origin', hover, 'X' );
	const hy = value( 'origin', hover, 'Y' );

	// Joined with a newline as getWrapperProps() always did, so saved `wrapStyle` stays the same without Hover values.
	return {
		normal: [
			normalParts.length ? `transform:${ normalParts.join( ' ' ) };` : '',
			nx || ny ? `transform-origin:${ nx || 'center' } ${ ny || 'center' };` : '',
		].filter( Boolean ).join( '\n' ),
		hover: [
			hoverParts.length ? `transform:${ hoverParts.join( ' ' ) };` : '',
			hx || hy ? `transform-origin:${ hx || nx || 'center' } ${ hy || ny || 'center' };` : '',
		].filter( Boolean ).join( '\n' ),
	};
}

/**
 * Build wrapper-level className + inline style from shared advanced attributes.
 * Empty strings collapse to `undefined` so block-specific CSS is not overridden.
 *
 * Returns `{ className, style }` ready to spread/merge into a block's
 * outer element (`useBlockProps` / `useBlockProps.save`).
 */
export function getWrapperProps( attributes = {} ) {
	const {
		ID,
		wrapBackground,
		wrapBackgroundHover,
		wrappadding,
		wrapborderRadius,
		wrapHoverborderRadius,
		wrapborder,
		wrapHoverborder,
		wrapTransform,
		wrapCustomClass,
		wrapTranslate,
		wrapTranslateHover,
		wrapScale,
		wrapScaleHover,
		wrapRotate,
		wrapRotateHover,
		wrapSkew,
		wrapSkewHover,
		wrapTransformOrigin,
		wrapTransformOriginHover,
		wrapBoxShadow,
		wrapBoxShadowHover,
		wrapTransitionDuration
	} = attributes;
	const toConvertStyles = [
		'wrap',
		'wrapHover'
	];
	const convertedStyle = convertInlineStyleStr(toConvertStyles, attributes);
	const uniqueClass = `wpmozo-wrap-${ ID }`;
	const isObj = (val) => val !== null && typeof val === "object";
	const transformPair = wpmozo_get_transform_pair(
		{ scale: wrapScale, rotate: wrapRotate, translate: wrapTranslate, skew: wrapSkew, origin: wrapTransformOrigin },
		{ scale: wrapScaleHover, rotate: wrapRotateHover, translate: wrapTranslateHover, skew: wrapSkewHover, origin: wrapTransformOriginHover }
	);
	const hoverBg = wrapBackgroundHover ? `background:${wrapBackgroundHover};` : '';
	const hoverConvertedStyle = convertedStyle.wrapHover ? `${convertedStyle.wrapHover};` : '';

	const hoverShadow = wpmozo_get_box_shadow( wrapBoxShadowHover );

	const hoverContent = [hoverBg, hoverConvertedStyle, hoverShadow, transformPair.hover]
		.filter(Boolean).join('\n');

	const normalBg = wrapBackground ? `background:${wrapBackground};` : '';
	const normalConvertedStyle = convertedStyle.wrap ? `${convertedStyle.wrap};` : '';

	const normalShadow = wpmozo_get_box_shadow( wrapBoxShadow );

	const normalContent = [ normalBg, normalConvertedStyle, normalShadow, transformPair.normal]
		.filter(Boolean).join('\n');
	const duration = wpmozo_is_empty( wrapTransitionDuration ) ? 300 : parseInt( wrapTransitionDuration, 10 ) || 0;
	let	style = normalContent ?  `body .${uniqueClass}#block-${ID} { ${normalContent} transition:all ${duration}ms;}` : `body .${uniqueClass}#block-${ID} {transition:all ${duration}ms;}`;
	if (hoverContent) {
		style += `body .${uniqueClass}#block-${ID}:hover,body .${uniqueClass}#block-${ID}.is_hover {${hoverContent}}`;
	}
	if ( typeof addDynamicCSS === 'function' ) {
		addDynamicCSS( uniqueClass, style, ID );
	}

	return {
		domProps: {
			className: `${wrapCustomClass || ''} ${uniqueClass}`,
			style: undefined,
		},
		wrapStyle: style
	};
}

/**
 * Merge base `useBlockProps`/`useBlockProps.save` options with the
 * shared wrapper attributes. Preserves the block's existing className
 * and style while layering wrapper background/spacing/border/transform
 * and the custom class on top.
 */
export function mergeWrapperProps( baseOptions = {}, attributes = {} ) {
    const wrap = getWrapperProps( attributes );
    return {
        wrapprops: {
            ...baseOptions,
            className: [ baseOptions.className, wrap.domProps.className ]
                .filter( Boolean ).join( ' ' ),
            style: { ...( baseOptions.style || {} ), ...wrap.domProps.style }
        },
        wrapStyle: wrap.wrapStyle
    };
}

// Export only selected functions for Pro plugin
if ( typeof window !== 'undefined' ) {
	window.WPMozoBNAUtils = window.WPMozoBNAUtils || {};
	Object.assign( window.WPMozoBNAUtils, {
		headingLevelsList,
		inspectorPanelTabs,
		convertInlineStyleStr,
		truncateContent,
		getWrapperProps,
		mergeWrapperProps,
		// Dynamic CSS helpers (used by pro block style.js files).
		minifyCSS,
		wpmozo_generate_style,
		wpmozo_parse_style,
		wpmozo_is_empty,
		// Add more functions here if needed.
	} );
}

export function wpmozo_get_text_shadow(attributes, key) {
	const x = attributes[key + 'X'] || '0px';
	const y = attributes[key + 'Y'] || '0px';
	const blur = attributes[key + 'Blur'] || '0px';
	const color = attributes[key + 'Color'] || '';

	if (wpmozo_is_empty(color)) {
		return '';
	}

	const opacity =
		typeof attributes[key + 'Opacity'] !== 'undefined' &&
		attributes[key + 'Opacity'] !== ''
			? attributes[key + 'Opacity']
			: 1;

	// Hex color support (#RRGGBB)
	if (
		typeof color === 'string' &&
		color.startsWith('#') &&
		color.length === 7
	) {
		const r = parseInt(color.slice(1, 3), 16);
		const g = parseInt(color.slice(3, 5), 16);
		const b = parseInt(color.slice(5, 7), 16);

		return `${x} ${y} ${blur} rgba(${r}, ${g}, ${b}, ${opacity})`;
	}

	// rgba(), rgb(), var(), gradient etc.
	return `${x} ${y} ${blur} ${color}`;
}