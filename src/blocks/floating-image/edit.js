import { __ } from '@wordpress/i18n';
import {
    InnerBlocks,
    useBlockProps,
    MediaPlaceholder
} from '@wordpress/block-editor';
import Inspector from './inspector';
import generateDynamicStyle from './style';
import { Fragment, useMemo, useEffect } from "@wordpress/element";
import { useRegistry } from '@wordpress/data';
import { createBlock } from '@wordpress/blocks';
import { wpmozo_is_empty, mergeWrapperProps } from '../../common/utils.js';
/**
 * Lets webpack process CSS, SASS or SCSS files referenced in JavaScript files.
 * Those files can contain any CSS code that gets applied to the editor.
 *
 * @see https://www.npmjs.com/package/@wordpress/scripts#using-css
 */
import './editor.scss';

export default function Edit(props) {
    const { attributes, setAttributes, clientId } = props;
    const registry = useRegistry();
    const wrapArgs = attributes?.ID && mergeWrapperProps( { 
        className: `wpmozo-bna-floating-image${ attributes?.wrapIsHover ? ' is_hover' : '' }` ,
        style: {}
    }, attributes ),
    wrapProps = wrapArgs?.wrapprops,
    blockProps = useBlockProps(wrapProps),
    wrapStyle = wrapArgs?.wrapStyle;
    
    const { images = [] } = attributes;
    const TEMPLATE = useMemo(() => {
        if (!wpmozo_is_empty(images)) {
            return images.map((image) => [
                'wpmozo/floating-image-item',
                { image },
            ]);
        }
        return [];
    }, [images]);
    useEffect( () => {
        if ( attributes.ID !== clientId ) {
            setAttributes( { ID: clientId } );
        }
        const updates = {};
        if ( attributes.ID !== clientId ) {
            updates.ID = clientId;
        }

        // wrapStyle recalculate karke attribute mein store karo
        if ( attributes.ID ) {
            if ( wrapStyle && wrapStyle !== attributes.wrapStyle ) {
                updates.wrapStyle = wrapStyle;
            }
        }

        if ( Object.keys( updates ).length ) {
            setAttributes( updates );
        }
    }, [ clientId, JSON.stringify( attributes ) ] );

    // Add the selected or uploaded images as items. Uploads can finish one by one, so this can run several
    // times: an image is added once, when it has its real URL (never the temporary blob: one).
    const addImages = ( media ) => {
        const { getBlock } = registry.select( 'core/block-editor' );
        const { replaceInnerBlocks, updateBlockAttributes } = registry.dispatch( 'core/block-editor' );
        const block = getBlock( clientId );
        if ( ! block ) {
            return; // The block was removed during the upload.
        }

        const images = Array.isArray( block.attributes.images ) ? [ ...block.attributes.images ] : [];
        const newImages = [];
        const replaced = [];
        ( Array.isArray( media ) ? media : [ media ] ).forEach( ( image ) => {
            if ( ! image?.url || image.url.startsWith( 'blob:' ) ) {
                return;
            }
            const index = images.findIndex( ( added ) => image.id ? added?.id === image.id : added?.url === image.url );
            if ( -1 === index ) {
                images.push( image );
                newImages.push( image );
            } else if ( images[ index ].url !== image.url ) {
                // WordPress gives a large or rotated photo a new URL once its smaller copy is ready.
                images[ index ] = image;
                replaced.push( image );
            }
        } );
        if ( ! newImages.length && ! replaced.length ) {
            return;
        }

        registry.batch( () => {
            replaced.forEach( ( image ) => block.innerBlocks
                .filter( ( item ) => item.attributes.image?.id === image.id )
                .forEach( ( item ) => updateBlockAttributes( item.clientId, { image } ) ) );
            if ( newImages.length ) {
                replaceInnerBlocks( clientId, [
                    ...getBlock( clientId ).innerBlocks,
                    ...newImages.map( ( image ) => createBlock( 'wpmozo/floating-image-item', { image } ) ),
                ], false );
            }
            updateBlockAttributes( clientId, { images } );
        } );
    };

    return (
        <Fragment>
            { wpmozo_is_empty(images) &&
                <MediaPlaceholder
                    multiple={true}
                    gallery={false}
                    onSelect={ addImages }
                    onSelectURL={false}
                    allowedTypes={['-','image']}
                    labels={{
                        title: __('Add Images', 'wpmozo-blocks-and-addons'),
                    }}
                    accept="image/*"
                />
            }

            { !wpmozo_is_empty(images) &&
                <Fragment>
                    <Inspector attributes={attributes} setAttributes={setAttributes} />
                    <div {...blockProps}>
                        <div className="wpmozo-bna-floating-image-wrapper">
                            <InnerBlocks
                                template={TEMPLATE}
                                templateLock={false}
                                allowedBlocks={['wpmozo/floating-image-item']}
                            />
                        </div>
                    </div>
                    <style>
                        { generateDynamicStyle({ attributes, clientId }) }
                    </style>
                </Fragment>
            }
        </Fragment>
    );
}
