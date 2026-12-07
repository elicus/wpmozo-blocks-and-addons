// deprecated/version-2.js
// Save output and attributes from before Odd Items Background lost its default: new blocks used
// to get grey stripes (#F0F0F0). A block saved with that default has no colour in its comment,
// so it validates here and keeps the grey, now stored as its own setting.
// The save function is a verbatim copy of save.js at 271dbba; its style comes from v2-style.js.
import metadata from '../block.json';
import advancedAttributes from '../../../common/components/advanced-panel/advancedAttributes';
import { __ } from "@wordpress/i18n";
import { useBlockProps } from '@wordpress/block-editor';
import generateDynamicStyle from "./v2-style";
import { mergeWrapperProps } from '../../../common/utils.js';

const Save = ( { attributes } ) => {

    const clientId = attributes.ID,
		wrapArgs = attributes?.ID && mergeWrapperProps( { 
			className: 'wpmozo-business-hours' ,
			style: {}
		}, attributes ),
		wrapProps = wrapArgs?.wrapprops,
		blockProps = useBlockProps.save(wrapProps),
		wrapStyle = wrapArgs?.wrapStyle;

	// Hours Item.
	let hoursItems = [];
	( attributes.hours || [] ).map( ( hourItem, index ) => {
		let itemKey = 'wpmozo-business-hour-item-' + clientId + '_' + index;
		hoursItems.push(
			<div key={ itemKey } className={"wpmozo_business_hours_item " + itemKey}>
				<div className="wpmozo_business_hour_wrapper">
					<div className='wpmozo_business_day'>{ hourItem.day }</div>
					<div className='wpmozo_business_time'>{ hourItem.time }</div>
				</div>
			</div>
		);
	} );

    return ( <>
		<style>{ generateDynamicStyle( { attributes } ) }</style>

		<div id={`block-${clientId}`} { ...blockProps}>
			<div className="wpmozo_business_hours_wrap">{ hoursItems }</div>
		</div>
	</> );
}

const V2 = {
	attributes: {
		...metadata.attributes,
		...advancedAttributes,
		hourItemBackgroundOdd: { type: 'string', default: '#F0F0F0' },
	},
	save: Save,
	// Keep the grey stripes the block was saved with.
	migrate( attributes ) {
		return { ...attributes, hourItemBackgroundOdd: attributes.hourItemBackgroundOdd ?? '#F0F0F0' };
	},
};

export default V2;
