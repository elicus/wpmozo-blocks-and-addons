import { __ } from '@wordpress/i18n';
import { useBlockProps, RichText } from '@wordpress/block-editor';
import Inspector from './inspector';
import { Fragment, useEffect } from "@wordpress/element";
import generateDynamicStyle from './style';
import WPMozoPriceListLayout from "./edit-layout";
import { mergeWrapperProps } from '../../common/utils.js';

/**
 * Lets webpack process CSS, SASS or SCSS files referenced in JavaScript files.
 * Those files can contain any CSS code that gets applied to the editor.
 *
 * @see https://www.npmjs.com/package/@wordpress/scripts#using-css
 */

export default function Edit(props) {

    const attributes = props.attributes,
        setAttributes = props.setAttributes,
        clientId = props.clientId,
        wrapArgs = attributes?.ID && mergeWrapperProps( { 
			className: `wpmozo-bna-price-list-item${ attributes?.wrapIsHover ? ' is_hover' : '' }` ,
			style: {}
		}, attributes ),
		wrapProps = wrapArgs?.wrapprops,
		blockProps = useBlockProps(wrapProps),
		wrapStyle = wrapArgs?.wrapStyle;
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

    // The parent Price List's layout and heading level, read live from block context. save() cannot
    // read context, so the two values that change the saved markup are also kept on the item, in step
    // with the parent (items added by code or pasted from another list get them here).
    const parentLayout = props.context?.[ 'wpmozo/priceListLayout' ] || 'layout1',
        parentNameHeadingLevel = props.context?.[ 'wpmozo/priceListNameHeadingLevel' ] || 'h4';
    useEffect( () => {
        if ( parentLayout !== attributes.parentLayout || parentNameHeadingLevel !== attributes.parentNameHeadingLevel ) {
            setAttributes( { parentLayout, parentNameHeadingLevel } );
        }
    }, [ parentLayout, parentNameHeadingLevel ] ); // eslint-disable-line react-hooks/exhaustive-deps

    // The layout reads the parent settings as parentAtts; build them from context, nothing is stored.
    const layoutProps = {
        ...props,
        attributes: { ...attributes, parentAtts: { layout: parentLayout, nameHeadingLavel: parentNameHeadingLevel } },
    };

    return (
        <Fragment>
            <Inspector attributes={attributes} setAttributes={setAttributes} />
            <style>
                { generateDynamicStyle({ attributes, clientId }) }
            </style>
            <div { ...blockProps} id={`block-${clientId}`}>
                <WPMozoPriceListLayout props={layoutProps} />
            </div>
        </Fragment>
    );
}
