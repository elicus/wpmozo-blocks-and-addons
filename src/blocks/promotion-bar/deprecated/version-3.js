// deprecated/version-3.js
// Save output from before the button showed its Button Text: it always printed "Get the deal"
// (translated) whatever the setting, so a bar with other button text saved that fixed label.
// The save function is a verbatim copy of save.js at 1c7d185; its style comes from v3-style.js.
import metadata from '../block.json';
import advancedAttributes from '../../../common/components/advanced-panel/advancedAttributes';
import { __ } from '@wordpress/i18n';
import { useBlockProps, RichText } from '@wordpress/block-editor';
import generateDynamicStyle from "./v3-style";
import { mergeWrapperProps } from '../../../common/utils.js';

const Save = ( { attributes } ) => {

	const { ID, className } = attributes,
		wrapArgs = attributes?.ID && mergeWrapperProps( { 
			className: 'wpmozo-promotion-bar' ,
			style: {}
		}, attributes ),
		wrapProps = wrapArgs?.wrapprops,
		blockProps = useBlockProps.save(wrapProps),
		wrapStyle = wrapArgs?.wrapStyle;

	const layout       = attributes.layout ?? 'layout1';
	const displayLabel = attributes.displayLabel ?? 'full';
	const hideDays     = attributes.hideDays ?? false;

	// Render image.
	let $image = '';
	if ( attributes.showImage && '' !== attributes.image ) {
		$image = <div className='wpmozo-image-wrap'>
			<img src={ attributes.image } alt={ attributes.imageAlt } className="wpmozo-promotion-bar-image" />
		</div>;
	}

	// Render title and description.
	let $title = '';
	if ( attributes.title && '' !== attributes.title ) {
		$title = <RichText.Content
			className="wpmozo-pb-title"
			tagName={ attributes.titleLevel }
			value={ attributes.title }
		/>;
	}
	let $description = '';
	if ( attributes.description && '' !== attributes.description ) {
		$description = <RichText.Content
			className="wpmozo-pb-desc"
			tagName='div'
			value={ attributes.description }
		/>;
	}

	let $button = '';
	if ( attributes.showButton && attributes.buttonUrl ) {
		let $buttonIcon = '';
		if ( attributes.buttonUseIcon && attributes.buttonIcon ) {
			$buttonIcon = <i className={ 'wpmozo-bna-icon ' + attributes.buttonIcon }></i>;
		}
		$button = <div className="wpmozo-bna-button-wrap">
			<a href={ attributes.buttonUrl }
				target={ ( 'external' === attributes.buttonLinkTarget ) ? '_blank' : false }
				className={ [
					'wpmozo-bna-button',
					'wpmozo_promotion_bar_button',
					( attributes.buttonUseIcon && attributes.buttonIconOnHover ) ? 'wpmozo-icon-on-hover' : '',
					( attributes.buttonUseIcon && 'before' === attributes.buttonIconPosition ) ? 'wpmozo-icon-at-before' : 'wpmozo-icon-at-after'
				].join(" ") }
			>
				<span className='wpmozo-bna-btn-text'>{ attributes.buttonText && __( 'Get the deal', 'wpmozo-blocks-and-addons' ) }</span>
				{ $buttonIcon }
			</a>
		</div>;
	}

	let $separator = '';
	if ( attributes.showSeparator ) {
		$separator = <span class="wpmozo-pb-separator">{attributes.separatorText ?? ':'}</span>;
	}

	// List of labels.
	const labels = {
		days    : { full: 'Days', short: 'Days', single: 'D' },
		hours   : { full: 'Hours', short: 'Hrs', single: 'H' },
		minutes : { full: 'Minutes', short: 'Min', single: 'M' },
		seconds : { full: 'Seconds', short: 'Sec', single: 'S' }
	};

	return ( <>
		{/* Only output <style> if ID exists. */}
		{ ( ID && '' !== ID ) && (
			<style>{ generateDynamicStyle( { attributes } ) }</style>
		) }

		<div { ...blockProps } id={`block-${ ID }`}>
			<div className={"wpmozo-promotion-bar-wrap " + layout}
				data-timestamp={ attributes.dateTimeTimestamp }
			>
				<div className="wpmozo-promotion-bar-inner">
					<div className="wpmozo-promotion-bar-content">
						{ $image }
						<div className="wpmozo-promotion-bar-content-inner">
							{ $title }{ $description }
						</div>
						{ ( 'layout2' === layout ) ? $button : '' }
					</div>
					<div className="wpmozo-promotion-bar-timer">
						{ ( false === hideDays ) ? 
							<div className="wpmozo-pb-timer-box wpmozo-pb-days">
								<span className="wpmozo-pb-number">00</span>
								{ ( 'none' !== displayLabel ) ? 
									<span className="wpmozo-pb-label">{ labels.days[ displayLabel ] }</span>
								: '' }
							</div>
						: '' }
						{ ( false === hideDays ) ? $separator : '' }
						<div className="wpmozo-pb-timer-box wpmozo-pb-hours">
							<span className="wpmozo-pb-number">00</span>
							{ ( 'none' !== displayLabel ) ? 
								<span className="wpmozo-pb-label">{ labels.hours[ displayLabel ] }</span>
							: '' }
						</div>
						{ $separator }
						<div className="wpmozo-pb-timer-box wpmozo-pb-minutes">
							<span className="wpmozo-pb-number">00</span>
							{ ( 'none' !== displayLabel ) ? 
								<span className="wpmozo-pb-label">{ labels.minutes[ displayLabel ] }</span>
							: '' }
						</div>
						{ $separator }
						<div className="wpmozo-pb-timer-box wpmozo-pb-seconds">
							<span className="wpmozo-pb-number">00</span>
							{ ( 'none' !== displayLabel ) ? 
								<span className="wpmozo-pb-label">{ labels.seconds[ displayLabel ] }</span>
							: '' }
						</div>
					</div>
					{ ( 'layout2' !== layout ) ? $button : '' }
				</div>
			</div>
		</div>
	</> );
}

const V3 = {
	attributes: {
		...metadata.attributes,
		...advancedAttributes,
	},
	save: Save,
};

export default V3;
