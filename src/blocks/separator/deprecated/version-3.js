// deprecated/version-3.js
// Save output from before a selected gradient always drew the line: the gradient was used only
// while the line colour was empty, and the colour defaults to #2b87da, so a block with both
// saved the solid colour.
// The save function is a verbatim copy of save.js at fa828c9; its style comes from v3-style.js.
import metadata from '../block.json';
import advancedAttributes from '../../../common/components/advanced-panel/advancedAttributes';
import { useBlockProps } from "@wordpress/block-editor";
import generateDynamicStyle from './v3-style';
import { mergeWrapperProps } from '../../../common/utils.js';

const Save = ( { attributes } ) => {

	const ID = attributes.ID,
		wrapArgs = attributes?.ID && mergeWrapperProps( { 
			className: 'wpmozo-bna-separator' ,
			style: {}
		}, attributes ),
		wrapProps = wrapArgs?.wrapprops,
		blockProps = useBlockProps.save(wrapProps),
		wrapStyle = wrapArgs?.wrapStyle;
	
	let position = '';
	if ( 'line' === attributes.separatorType ) {
		if( 'onlySeparator' === attributes.lineUseWith ) {
			position = 'align-none';
		} else if ( 'textSeparator' === attributes.lineUseWith ) {
			position = `align-${undefined !== attributes.textAlign ? attributes.textAlign : 'none'}`;
		} else if ( 'iconSeparator' === attributes.lineUseWith ) {
			position = `align-${attributes.iconPosition}`;
		} else {
			position = `align-${attributes.imagePosition}`;
		}
	}

	return ( <>
		<style>{ generateDynamicStyle( { attributes } ) }</style>

		<div id={`block-${ID}`} { ...blockProps}>
			{ "line" === attributes.separatorType && (
				<div className={`wpmozo-bna-separator-container ${position}`}>
					<div className="wpmozo-bna-line wpmozo-bna-line-before"></div>
						{ 'textSeparator' === attributes.lineUseWith && (
							<div className="wpmozo-bna-text-wrapper">
								<p>{`${attributes.separatorText}`}</p>
							</div>
						) }
						{ 'iconSeparator' === attributes.lineUseWith && true !== attributes.styleIcon && (
							<div className="wpmozo-bna-icon-wrapper">
								<i className={ attributes.separatorIcon }></i>
							</div>
						) }
						{ 'iconSeparator' === attributes.lineUseWith && true === attributes.styleIcon && ('square' === attributes.iconShape || 'circle' === attributes.iconShape) && (
							<div className="wpmozo-bna-icon-wrapper">
								<i className={ attributes.separatorIcon +' wpmozo-bna-icon-' + attributes.iconShape  + ( true === attributes.enableShapeBorder ? (' wpmozo-bna-icon-shape-border') : '' ) }></i>
							</div>

						) }
						{ 'iconSeparator' === attributes.lineUseWith && true === attributes.styleIcon && 'hexagon' === attributes.iconShape && (
							<div className="wpmozo-bna-icon-wrapper shape-hexagon">
								<div className={"hexagon" + ( true === attributes.enableShapeBorder ? (' wpmozo-bna-border-hex') : '' )}>
									<i className={ attributes.separatorIcon }></i>
								</div>
							</div>
						) }
						{ 'imageSeparator' === attributes.lineUseWith && (
							<img className="wpmozo-bna-separator-image" src={( attributes.separatorImage ) ? attributes.separatorImage : "WPMozoEditorObj.placeholderImg" }/>
						) }
					<div className="wpmozo-bna-line wpmozo-bna-line-after"></div>
				</div>
			) }
			{ 'shadow' === attributes.separatorType && (
				<div className="wpmozo-bna-shadow"></div>
			) }
		</div>
	</> );
};

const V3 = {
	attributes: {
		...metadata.attributes,
		...advancedAttributes,
	},
	save: Save,
};

export default V3;
