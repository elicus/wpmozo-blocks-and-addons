// deprecated/version-2.js
// Save output from before the Read More button lost its default 2px solid #313131 border.
// Timelines that kept that default saved the border in their <style>; they validate here and keep
// the border (it is carried over as an explicit setting). The button text default is the current
// one, so their buttons follow the new "Read more" like the front end, which renders the posts.
// The save function is a verbatim copy of save.js at 1c7d185; its style comes from v2-style.js.
import metadata from '../block.json';
import advancedAttributes from '../../../common/components/advanced-panel/advancedAttributes';
import { useBlockProps } from '@wordpress/block-editor';
import { renderToString } from '@wordpress/element';

import generateDynamicStyle from './v2-style';
import { mergeWrapperProps } from '../../../common/utils.js';

const Save = ( { attributes } ) => {

    const { ID, className } = attributes,
		wrapArgs = attributes?.ID && mergeWrapperProps( { 
			className: 'wpmozo-advanced-button' ,
			style: {}
		}, attributes ),
		wrapProps = wrapArgs?.wrapprops,
		blockProps = useBlockProps.save(wrapProps),
		wrapStyle = wrapArgs?.wrapStyle;

	// Get attrs.
	const layout      = attributes.layout ?? 'layout1';
	const orientation = attributes.orientation ?? 'alternate';

    return ( <>
		{/* Only output <style> if ID exists. */}
		{ ( ID && '' !== ID ) && (
			<style>{ generateDynamicStyle( { attributes } ) }</style>
		) }

		<div { ...blockProps } id={`block-${ID}`}>
			<div className={`wpmozo_bna_blog_timeline_wrapper ${layout} wpmozo_bna_blog_timeline_${orientation}`}
				dangerouslySetInnerHTML={ {
					__html: (( attributes.postItemsDB || '' ) +
					renderToString( <div className={`wpmozo_bna_stem_wrapper wpmozo_bna_blog_timeline_${orientation}_stem`}>
						<div className="wpmozo_bna_blog_stem"></div>
					</div> )) ?? ''
				} }
			/>
		</div>
	</> );
}

const V2 = {
	attributes: {
		...metadata.attributes,
		...advancedAttributes,
		buttonborder: { type: 'object', default: { width: '2px', style: 'solid', color: '#313131' } },
	},
	save: Save,
};

export default V2;
