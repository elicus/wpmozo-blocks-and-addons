// deprecated/version-3.js
// Save output before an item without an ID (inserted through a pattern or code, never opened in the
// editor) got a stable key: it was saved as id="block-undefined", without the item classes.
// The save function is a verbatim copy of save.js at 0457c20; its style comes from v3-style.js.
import metadata from '../block.json';
import advancedAttributes from '../../../common/components/advanced-panel/advancedAttributes';
import { useBlockProps } from '@wordpress/block-editor';
import generateDynamicStyle from './v3-style';
import { wpmozo_is_empty, mergeWrapperProps } from '../../../common/utils.js';

const Save = function save({ attributes }) {
    const WPMozoEditorObj = wpmozo_bna_editor_object;

    const ID = attributes.ID,
        clientId = ID,
        altText = ! wpmozo_is_empty( attributes.altText ) 
            ? attributes.altText
            : 'alt',
        wrapArgs = attributes?.ID && mergeWrapperProps( { 
			className: 'wpmozo-bna-floating-image-item floating-image-item' ,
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
        <div {...blockProps} id={`block-${ID}`}>
            { attributes.image &&
            <img className="floating-image" src={( attributes.image.url ) ? attributes.image.url : "" } alt={altText} />
            }
            { !attributes.image &&
                <img className="floating-image" src={WPMozoEditorObj.placeholderImg } alt={altText} />
            }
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
