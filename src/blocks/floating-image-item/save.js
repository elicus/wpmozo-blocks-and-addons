import { useBlockProps } from '@wordpress/block-editor';
import generateDynamicStyle from './style';
import { wpmozo_is_empty, mergeWrapperProps } from '../../common/utils.js';

// The settings as text with sorted keys and without unset values, so the same settings always give the
// same text (the editor and a parsed post hold them in different key orders).
const settingsText = ( value ) => {
    if ( Array.isArray( value ) ) {
        return `[${ value.map( settingsText ).join( ',' ) }]`;
    }
    if ( value && 'object' === typeof value ) {
        return `{${ Object.keys( value ).sort()
            .filter( ( key ) => undefined !== value[ key ] )
            .map( ( key ) => `${ JSON.stringify( key ) }:${ settingsText( value[ key ] ) }` )
            .join( ',' ) }}`;
    }
    return JSON.stringify( value );
};

// An item gets its ID when the editor shows it. One saved without an ID (inserted through a pattern or
// code and never shown in the editor) gets a stable key made from its settings instead, so its position
// and size rules still have a selector of their own. Items with the same settings get the same key and
// the same rules.
const fallbackID = ( attributes ) => {
    const text = settingsText( attributes );
    let hash = 0x811c9dc5;
    for ( let i = 0; i < text.length; i++ ) {
        hash ^= text.charCodeAt( i );
        hash = Math.imul( hash, 0x01000193 );
    }
    return `fi-${ ( hash >>> 0 ).toString( 36 ) }`;
};

export default function save({ attributes }) {
    const WPMozoEditorObj = wpmozo_bna_editor_object;

    const ID = attributes.ID || fallbackID( attributes ),
        itemAttributes = { ...attributes, ID },
        clientId = ID,
        altText = ! wpmozo_is_empty( attributes.altText )
            ? attributes.altText
            : 'alt',
        wrapArgs = mergeWrapperProps( {
			className: 'wpmozo-bna-floating-image-item floating-image-item' ,
			style: {}
		}, itemAttributes ),
		wrapProps = wrapArgs?.wrapprops,
		blockProps = useBlockProps.save(wrapProps),
		wrapStyle = wrapArgs?.wrapStyle;

    return (
    <>
        <style>
            { generateDynamicStyle({ attributes: itemAttributes, clientId }) }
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
