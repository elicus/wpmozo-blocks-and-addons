/**
 * External dependencies
 */
import { at, concat, find } from 'lodash';
import { Fragment } from "@wordpress/element";
import { View } from '@wordpress/primitives';

/**
 * WordPress dependencies
 */
import { __ } from '@wordpress/i18n';
import { compose } from '@wordpress/compose';
import { createBlobURL } from '@wordpress/blob';
import { createBlock } from '@wordpress/blocks';
import { store as blockEditorStore, MediaPlaceholder, useBlockProps, useInnerBlocksProps, InnerBlocks } from '@wordpress/block-editor';
import { Notice } from '@wordpress/components';
import { Platform, useEffect, useMemo } from '@wordpress/element';
import { useDispatch, useSelect } from '@wordpress/data';

import Inspector from './inspector';
import generateDynamicStyle from './style';

/**
 * Lets webpack process CSS, SASS or SCSS files referenced in JavaScript files.
 * Those files can contain any CSS code that gets applied to the editor.
 *
 * @see https://www.npmjs.com/package/@wordpress/scripts#using-css
 */
import './editor.scss';
import { pickRelevantMediaFiles } from "../../common/components/wpmozo-block-gallery/shared-helpers";
import { mergeWrapperProps } from '../../common/utils.js';

const ALLOWED_MEDIA_TYPES = [ 'image' ];
const PLACEHOLDER_TEXT = Platform.isNative
	? __( 'ADD MEDIA', 'wpmozo-blocks-and-addons' )
	: __( 'Drag images, upload new ones or select files from your library.', 'wpmozo-blocks-and-addons' );

export default function Edit( props ) {

	const {
		setAttributes,
		attributes,
		clientId,
		noticeOperations,
		isSelected,
	} = props,
		wrapArgs = attributes?.ID && mergeWrapperProps( { 
			className: `wpmozo-wavy-gallery${ attributes?.wrapIsHover ? ' is_hover' : '' }` ,
			style: {}
		}, attributes ),
		wrapProps = wrapArgs?.wrapprops,
		blockProps = useBlockProps(wrapProps),
		wrapStyle = wrapArgs?.wrapStyle;
	const isSaving = useSelect(select =>
		select('core/editor').isSavingPost()
	);
	useEffect(() => {
			setAttributes({wrapIsHover: false});
	}, [isSaving]);
	// Ensure ID is set once (no render-time mutation).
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
	}, [ clientId, JSON.stringify( attributes ) ] ); // eslint-disable-line react-hooks/exhaustive-deps.

	const {
		replaceInnerBlocks,
		updateBlockAttributes,
		__unstableMarkNextChangeAsNotPersistent,
	} = useDispatch( blockEditorStore );

	const { getBlock, preferredStyle } = useSelect( ( select ) => {
		const settings = select( blockEditorStore ).getSettings();
		const preferredStyleVariations =
			settings.__experimentalPreferredStyleVariations;
		return {
			getBlock:       select( blockEditorStore ).getBlock,
			preferredStyle: preferredStyleVariations?.value?.[ 'core/image' ],
		};
	}, [] );

	const innerBlockImages = useSelect(
		( select ) => {
			return select( blockEditorStore ).getBlock( clientId )?.innerBlocks;
		},
		[ clientId ]
	);

	const images = useMemo(
		() =>
			innerBlockImages?.map( ( block ) => ( {
				attributes:       block.attributes,
				clientId:         block.clientId,
				fromSavedContent: Boolean( block.originalContent ),
				id:               block.attributes.id,
				url:              block.attributes.url,
				caption:          block.attributes.caption?.text ? block.attributes.caption.text : block.attributes.caption,
			} ) ),
		[ innerBlockImages ]
	);

	// save() does not serialize the inner core/image blocks, so after a reload they are gone
	// and only images_data survives. Rebuild them from images_data, so the media modal
	// preselects the current images and adding more keeps them. Not persistent: no undo level.
	useEffect( () => {
		const savedImages = attributes.images_data;
		if ( innerBlockImages?.length || ! Array.isArray( savedImages ) || ! savedImages.length ) {
			return;
		}
		const restoredBlocks = savedImages
			.filter( ( image ) => image?.url )
			.map( ( image ) => createBlock( 'core/image', image.attributes || {
				id:      image.id,
				url:     image.url,
				alt:     image.alt,
				caption: image.caption,
			} ) );
		if ( restoredBlocks.length ) {
			__unstableMarkNextChangeAsNotPersistent();
			replaceInnerBlocks( clientId, restoredBlocks, false );
		}
	}, [] ); // eslint-disable-line react-hooks/exhaustive-deps

	// Set attributes.images whenever images change
	useEffect( () => {
		if ( Array.isArray( images ) && images.length > 0 ) {
			// Ignore clientId: rebuilt inner blocks get new clientIds, but the saved data is the same.
			const withoutClientId = ( list ) => JSON.stringify(
				( list || [] ).map( ( { clientId: omit, ...rest } ) => rest ) // eslint-disable-line no-unused-vars
			);
			if ( withoutClientId( images ) !== withoutClientId( attributes.images_data ) ) {
				setAttributes( { images_data: images } );
			}
		}
	}, [ images, JSON.stringify( attributes ) ] );

	useEffect( () => {
		// Re-init only this block, in the window that renders it (the editor iframe when present).
		const event = new CustomEvent( 'WPMozoWavyGalleryPropsChanged', {
			detail: { clientId: attributes.ID }
		} );
		const iframe = document.querySelector( 'iframe[name="editor-canvas"]' );
		( iframe?.contentWindow || window ).dispatchEvent( event );
	}, [ JSON.stringify(attributes) ] );

	useEffect( () => {
		const changedAttributes = {};
		const blocks = [];
		getBlock( clientId )?.innerBlocks.forEach( ( block ) => {
			blocks.push( block.clientId );
			changedAttributes[ block.clientId ] = { className: 'masonry-brick' };
		} );
		updateBlockAttributes( blocks, changedAttributes, true );
	}, [] );

	function isValidFileType( file ) {
		return (
			ALLOWED_MEDIA_TYPES.some(
				( mediaType ) => file.type?.indexOf( mediaType ) === 0
			) || file.url?.indexOf( 'blob:' ) === 0
		);
	}

	function updateImages( selectedImages ) {
		const newFileUploads =
			Object.prototype.toString.call( selectedImages ) ===
			'[object FileList]';

		const imageArray = newFileUploads
			? Array.from( selectedImages ).map( ( file ) => {
				if ( ! file.url ) {
					return pickRelevantMediaFiles( {
						url: createBlobURL( file ),
					} );
				}
				return file;
			} )
			: selectedImages;

		if ( !! newFileUploads && ! imageArray.every( isValidFileType ) ) {
			noticeOperations.removeAllNotices();
			noticeOperations.createErrorNotice(
				__(
					'If uploading to a gallery all files need to be image formats', 'wpmozo-blocks-and-addons'
				),
				{ id: 'gallery-upload-invalid-file' }
			);
		}

		const processedImages = imageArray
			.filter( ( file ) => file.url || isValidFileType( file ) )
			.map( ( file ) => {
				if ( ! file.url ) {
					return pickRelevantMediaFiles( {
						url: createBlobURL( file ),
					} );
				}
				return file;
			} );

		const newOrderMap = processedImages?.reduce(
			( result, image, index ) => (
				( result[ image.id ] = index ), result
			),
			{}
		);

		const existingImageBlocks = ! newFileUploads
			? innerBlockImages.filter( ( block ) =>
				processedImages.find(
					( img ) => img.id === block.attributes.id
				)
			)
			: innerBlockImages;

		const newCaptions = Array.from( selectedImages ).reduce( ( previous, image ) => {
			const previousReturnedObject = !! previous?.mime ? {} : previous;
			return { ...previousReturnedObject, [ `${ image.id }` ]: image.caption };
		} );

		existingImageBlocks?.forEach( ( image ) => {
			const compareCaption = newCaptions[ image.attributes.id ];
			if ( image.attributes.caption !== compareCaption ) {
				image.attributes.caption = compareCaption;
			}
		} );

		const newImageList = processedImages.filter(
			( img ) =>
				! existingImageBlocks.find(
					( existingImg ) => img.id === existingImg.attributes.id
				)
		);

		const newBlocks = newImageList.map( ( image ) => {
			return createBlock( 'core/image', {
				alt:     image.alt,
				caption: image.caption,
				id:      image.id,
				url:     image.url,
			} );
		} );

		replaceInnerBlocks(
			clientId,
			concat( existingImageBlocks, newBlocks ).sort(
				( a, b ) =>
					newOrderMap[ a.attributes.id ] -
					newOrderMap[ b.attributes.id ]
			)
		);
	}

	function onUploadError( message ) {
		noticeOperations.removeAllNotices();
		noticeOperations.createErrorNotice( message );
	}

	const hasImages      = !! images.length;
	const hasImageIds    = hasImages && images.some( ( image ) => !! image.id );
	const imagesUploading = images.some(
		( img ) => ! img.id && img.url?.indexOf( 'blob:' ) === 0
	);

	const mediaPlaceholder = (
		<MediaPlaceholder
			accept="image/*"
			addToGallery={ hasImageIds }
			allowedTypes={ ALLOWED_MEDIA_TYPES }
			disableMediaButtons={
				( hasImages && ! isSelected ) || imagesUploading
			}
			handleUpload={ true }
			isAppender={ hasImages }
			labels={ {
				instructions: ! hasImages && PLACEHOLDER_TEXT,
				title:        ! hasImages && __( 'Wavy Gallery', 'wpmozo-blocks-and-addons' ),
			} }
			multiple
			onError={ onUploadError }
			onSelect={ updateImages }
			value={ hasImageIds ? images : {} }
		/>
	);

	return (
		<Fragment>
			<Inspector attributes={ attributes } setAttributes={ setAttributes } />
			<style>{ generateDynamicStyle( { attributes } ) }</style>

			<div { ...blockProps} id={ `block-${ attributes.ID }` }>
				<div className="wpmozo_wavy_gallery_wrapper" data-show_overlay_title={`${attributes.showOverlayTitle}`} data-grayscale={ false === attributes.grayscale ? 'false' : undefined }>
					<div className="wpmozo_wavy_gallery_items">
						<div className="wpmozo_wavy_gallery_items">
							{attributes.images_data && attributes.images_data.length > 0 && (
								attributes.images_data.map((image, idx) => (
									<div className="wpmozo_wavy_gallery_item">
										<img className={`wpmozo_wavy_gallery_image wpmozo-img`} src={image.url}
												alt={image.alt || ''} title={image.caption || ''}/>
									</div>
								))
							)}
						</div>
					</div>
				</div>
				{ isSelected && (
					<View className="gallery-media-placeholder-wrapper">
						{ mediaPlaceholder }
					</View>
				) }
			</div>
		</Fragment>
	);
}
