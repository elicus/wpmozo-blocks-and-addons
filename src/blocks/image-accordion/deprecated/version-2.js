// deprecated/version-2.js
// Save output before the text alignment, text colour and heading/link colour rules were written as
// their own rules: they were placed inside the block's nested rule as bare declarations and an
// "h1, h2, h3, h4, h5, h6, a" selector.
// The save function is a verbatim copy of save.js at 0457c20; its style comes from v2-style.js.
import metadata from '../block.json';
import advancedAttributes from '../../../common/components/advanced-panel/advancedAttributes';
import { InnerBlocks, useBlockProps, useInnerBlocksProps } from '@wordpress/block-editor';
import generateDynamicStyle from './v2-style';
import { mergeWrapperProps } from '../../../common/utils.js';

const Save = function save({ attributes }) {
    
    const { ID, className } = attributes,
        wrapArgs = attributes?.ID && mergeWrapperProps( { 
			className: 'wpmozo-image-accordion' ,
			style: {}
		}, attributes ),
		wrapProps = wrapArgs?.wrapprops,
		blockProps = useBlockProps.save(wrapProps),
		wrapStyle = wrapArgs?.wrapStyle;

    return (
        <>
            {/* Only output <style> if ID exists. */}
            { ( ID && '' !== ID ) && (
                <style>{ generateDynamicStyle( { attributes } ) }</style>
            ) }
            <div { ...blockProps } id={`block-${ID}`}>
                <div 
                    className={`wpmozo-bna-image-accordion-wrapper wpmozo-bna-image-accordion-content-${attributes.contentAlignment} ${attributes.accordionOrientation}`}
                    data-trigger={attributes.accordionTrigger}
                    data-default-active={attributes.activeAccordion}
                >
                    <InnerBlocks.Content/>
                </div>
            </div>
        </>
    );
}

const V2 = {
	attributes: {
		...metadata.attributes,
		...advancedAttributes,
	},
	save: Save,
};

export default V2;
