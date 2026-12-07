// deprecated/version-3.js
// Save output from before the Price List also set the hexagon icon size in its own CSS (items took
// it from a copy of the parent's settings).
// The save function is a verbatim copy of save.js at 271dbba; its style comes from v3-style.js.
import metadata from '../block.json';
import advancedAttributes from '../../../common/components/advanced-panel/advancedAttributes';
import { InnerBlocks, useBlockProps, useInnerBlocksProps } from '@wordpress/block-editor';
import generateDynamicStyle from './v3-style';
import { mergeWrapperProps } from '../../../common/utils.js';

const Save = function save({ attributes }) {
    const clientId = attributes.ID,
        TEMPLATE = [
            [ 'wpmozo/price-list-item', {} ] // Prefills a child block when parent is inserted
        ],
        // Same class the editor adds, so the currency position also applies on the front end.
        currencyPosition = ( 'right' === attributes.currencySymbolPosition ) ? ' wpmozo-bna-currency-pos-right' : '',
        wrapArgs = attributes?.ID && mergeWrapperProps( { 
			className: `wpmozo-bna-price-list${currencyPosition}` ,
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

const V3 = {
	attributes: {
		...metadata.attributes,
		...advancedAttributes,
	},
	save: Save,
};

export default V3;
