// deprecated/version-2.js
// Save output from before the item read its parent Price List's settings from block context: the
// editor copied all the parent's attributes into parentAtts on every render (without setAttributes),
// and the layout, heading level and icon size came from that copy.
// The save function is a verbatim copy of save.js at 271dbba; its style comes from v2-style.js and its
// layout from the unchanged ../save-layout.
import metadata from '../block.json';
import advancedAttributes from '../../../common/components/advanced-panel/advancedAttributes';
import { useBlockProps } from '@wordpress/block-editor';
import generateDynamicStyle from './v2-style';
import WPMozoPriceListLayout from "../save-layout";
import { mergeWrapperProps } from '../../../common/utils.js';

const Save = function save({ attributes }) {

    const clientId   = attributes.ID,
        wrapArgs = attributes?.ID && mergeWrapperProps( { 
			className: 'wpmozo-bna-price-list-item' ,
			style: {}
		}, attributes ),
		wrapProps = wrapArgs?.wrapprops,
		blockProps = useBlockProps.save(wrapProps),
		wrapStyle = wrapArgs?.wrapStyle;

    return (
        <>
            <style>
                { generateDynamicStyle({ attributes, clientId }) }
            </style>
            <div {...blockProps} id={`block-${clientId}`}>
                <WPMozoPriceListLayout attributes={attributes} />
            </div>
        </>
    );
}

const V2 = {
	attributes: {
		...metadata.attributes,
		...advancedAttributes,
		parentAtts: { type: 'object' },
	},
	save: Save,
	// Keep the layout and heading level the item was saved with (layout 2 when no layout was copied),
	// as the item's own values; the editor brings them in line with the parent from block context.
	migrate( { parentAtts, ...attributes } ) {
		return {
			...attributes,
			parentLayout: 'layout1' === parentAtts?.layout ? 'layout1' : 'layout2',
			parentNameHeadingLevel: parentAtts?.nameHeadingLavel || 'h4',
		};
	},
};

export default V2;
