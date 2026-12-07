// deprecated/version-2.js
// Save output from before the default strip size changed from 60 x 240 px to 120 x 440 px.
// Galleries that kept the old default saved 60 x 240 in their <style>; they validate here and keep
// that size (it is carried over as an explicit setting).
// The save function is a verbatim copy of save.js at 1c7d185; its style comes from v2-style.js.
import metadata from '../block.json';
import advancedAttributes from '../../../common/components/advanced-panel/advancedAttributes';
import { useBlockProps } from '@wordpress/block-editor';
import generateDynamicStyle from './v2-style';
import { mergeWrapperProps } from '../../../common/utils.js';

function save({ attributes }) {

	const { ID, className } = attributes,
		wrapArgs = attributes?.ID && mergeWrapperProps( { 
			className: 'wpmozo-wavy-gallery' ,
			style: {}
		}, attributes ),
		wrapProps = wrapArgs?.wrapprops,
		blockProps = useBlockProps.save(wrapProps),
		wrapStyle = wrapArgs?.wrapStyle;

	return (<>
		{attributes.images_data && (
			<>
				{/*Only output <style> if ID exists.*/}
				{ ( ID && '' !== ID ) && (
					<style>{ generateDynamicStyle( { attributes } ) }</style>
				) }

				<div {...blockProps} id={`block-${ ID }`}>
					<div className="wpmozo_wavy_gallery_wrapper" data-show_overlay_title={`${attributes.showOverlayTitle}`} data-grayscale={ false === attributes.grayscale ? 'false' : undefined }>
						<div className="wpmozo_wavy_gallery_items">
							<div className="wpmozo_wavy_gallery_items">
								{attributes.images_data && attributes.images_data.length > 0 && (
									attributes.images_data.map((image, idx) => (
										<div className="wpmozo_wavy_gallery_item">
											<img className={`wpmozo_wavy_gallery_image`} src={image.url}
												 alt={image.alt || ''} title={image.caption || ''}/>
										</div>
									))
								)}
							</div>
						</div>
					</div>
				</div>
			</>
		)}
	</>);
}

const V2 = {
	attributes: {
		...metadata.attributes,
		...advancedAttributes,
		imagesWidth: { type: [ 'string', 'number' ], default: 60 },
		imagesHeight: { type: [ 'string', 'number' ], default: 240 },
	},
	save,
};

export default V2;
