// deprecated/version-3.js
// Save output before width and height got their unit settings (a size saved without a unit printed
// invalid CSS, an unset or reset size printed "undefined" or nothing). The save function is a verbatim
// copy of save.js at 1e67425; its style comes from v3-style.js.
import metadata from '../block.json';
import advancedAttributes from '../../../common/components/advanced-panel/advancedAttributes';
import { useBlockProps } from "@wordpress/block-editor";
import generateDynamicStyle from './v3-style';
import { mergeWrapperProps } from '../../../common/utils.js';

function save({attributes}) {
	const ID = attributes.ID,
		wrapArgs = attributes?.ID && mergeWrapperProps( { 
			className: 'wpmozo-bna-scroll-image' ,
			style: {}
		}, attributes ),
		wrapProps = wrapArgs?.wrapprops,
		blockProps = useBlockProps.save(wrapProps),
		wrapStyle = wrapArgs?.wrapStyle;

	let image = (attributes.image) ? attributes.image : wpmozo_bna_editor_object.placeholderImg,
		title = attributes.imageTitle;

	return ( <>
		<style>{ generateDynamicStyle( { attributes } ) }</style>

		<div { ...blockProps} id={`block-${ID}`}
		>
			<div className="wpmozo-bna-scroll-image-wrapper">
				<div className="wpmozo-bna-scroll-image-inner-wrap" data-direction={`${attributes.scrollDirection}`}>
					<img className="wpmozo-bna-scroll-image-img" title={title} src={image} alt={attributes.imageAlt} />
				</div>
			</div>
		</div>
	</> );
}

const V3 = {
	attributes: {
		...metadata.attributes,
		...advancedAttributes,
	},
	save,
};

export default V3;
