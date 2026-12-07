import { __ } from "@wordpress/i18n";

import {
	PanelBody,
	Notice,
	ToggleControl,
} from "@wordpress/components";
import {
	WpmozoIconpicker,
	WpmozoMediaUploader,
	WpmozoRangeSize,
} from '../../../common/components/index';

export const GeneralPanel = ( { attributes, setAttributes } ) => {
	const props = { attributes, setAttributes, preAttributes: {} };

	return (
		<>
			<PanelBody title={ __( 'Display', 'wpmozo-blocks-and-addons' ) } initialOpen={true}>
				<WpmozoRangeSize
					props={ props }
					label={ __( 'Images Width', 'wpmozo-blocks-and-addons' ) }
					rangeSizeKey="imagesWidth"
					min={ 10 } max={ 300 } step={ 1 }
					sliderOnlyLimits
				/>
				<WpmozoRangeSize
					props={ props }
					label={ __( 'Images Height', 'wpmozo-blocks-and-addons' ) }
					rangeSizeKey="imagesHeight"
					min={ 10 } max={ 700 } step={ 1 }
					sliderOnlyLimits
				/>
				<WpmozoRangeSize
					props={ props }
					label={ __( 'Images Gap', 'wpmozo-blocks-and-addons' ) }
					rangeSizeKey="imagesGap"
					min={ 0 } max={ 150 } step={ 1 }
					sliderOnlyLimits
				/>
				<ToggleControl
					label={__('Grayscale Photos', 'wpmozo-blocks-and-addons')}
					help={__('Shows the photos in black and white until hovered. Turn off to show them in colour.', 'wpmozo-blocks-and-addons')}
					checked={false !== attributes.grayscale}
					onChange={(newValue) => setAttributes({grayscale: newValue})}
				/>
				<ToggleControl
					label={__('Show Caption on Lightbox', 'wpmozo-blocks-and-addons')}
					checked={attributes.showOverlayTitle}
					onChange={(newValue) => setAttributes({showOverlayTitle: newValue})}
				/>
			</PanelBody>
		</>
	);
};
