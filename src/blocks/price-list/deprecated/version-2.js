// deprecated/version-2.js
// Save output before the currency position class was saved on the wrapper.
// The save function is a verbatim copy of save.js at d21379e; its style comes from v2-style.js.
import metadata from '../block.json';
import advancedAttributes from '../../../common/components/advanced-panel/advancedAttributes';
import { InnerBlocks, useBlockProps, useInnerBlocksProps } from '@wordpress/block-editor';
import generateDynamicStyle from './v2-style';
import { mergeWrapperProps } from '../../../common/utils.js';

function save({ attributes }) {
    const clientId = attributes.ID,
        TEMPLATE = [
            [ 'wpmozo/price-list-item', {} ] // Prefills a child block when parent is inserted
        ],
        wrapArgs = attributes?.ID && mergeWrapperProps( { 
			className: 'wpmozo-bna-price-list' ,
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
                <InnerBlocks.Content/>
            </div>
        </>
    );
}

const V2 = {
	attributes: {
		...metadata.attributes,
		...advancedAttributes,
	},
	save,
};

export default V2;
