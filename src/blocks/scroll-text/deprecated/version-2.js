// deprecated/version-2.js
// Save output before phones dropped the wrapper's own line height: every line was at least as tall
// as .wpmozo-scroll-text-inner's 55px / 1.3 (71.5px), so smaller text had big gaps between lines.
// The save function is a verbatim copy of save.js at 271dbba; its style comes from v2-style.js.
import metadata from '../block.json';
import advancedAttributes from '../../../common/components/advanced-panel/advancedAttributes';
import { useBlockProps } from "@wordpress/block-editor";
import generateDynamicStyle from "./v2-style";
import { mergeWrapperProps } from '../../../common/utils.js';

const Save = ( { attributes } ) => {

	const clientId = attributes.ID,
		wrapArgs = attributes?.ID && mergeWrapperProps( { 
			className: 'wpmozo-scroll-text' ,
			style: {}
		}, attributes ),
		wrapProps = wrapArgs?.wrapprops,
		blockProps = useBlockProps.save(wrapProps),
		wrapStyle = wrapArgs?.wrapStyle;

	return ( <>
		<style>{ generateDynamicStyle( { attributes } ) }</style>

		<div id={`block-${clientId}`} { ...blockProps}>
			<div className="wpmozo-scroll-text-wrap"
				data-scroll_effect={ attributes.scrollEffect || 'fade' }
				data-split={ attributes.splitBy || 'word' }
				data-animation_start_element_pos={ attributes.animationStartElementPos || '0%' }
				data-animation_start_viewport_pos={ attributes.animationStartViewportPos || '80%' }
				data-animation_end_element_pos={ attributes.animationEndElementPos || '0%' }
				data-animation_end_viewport_pos={ attributes.animationEndViewportPos || '40%' }
			>
				<div className="wpmozo-scroll-text-inner">
					{ attributes.scrollText || __( 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Duis non augue eget est vestibulum ultrices eu in leo. Quisque sem diam, finibus ac condimentum eu, finibus id arcu', 'wpmozo-blocks-and-addons' ) }
				</div>
			</div>
		</div>
	</> );
}

const V2 = {
	attributes: {
		...metadata.attributes,
		...advancedAttributes,
	},
	save: Save,
};

export default V2;
