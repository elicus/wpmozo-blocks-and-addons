import { __ } from '@wordpress/i18n';
import { useState } from '@wordpress/element';
import {
	__experimentalToolsPanel,
	__experimentalToolsPanelItem,
	__experimentalUnitControl,
	RangeControl,
	BaseControl,
	Button,
} from '@wordpress/components';
import {wpmozo_is_empty} from '../../utils.js';

const WpmozoRangeSize = (args) => {
	const { rangeSizeKey, props } = args;
	const preAttributes = props.preAttributes;

	const setValue = (valueType = 'value', value) => {
		if (valueType === 'value') {
			if (
				value === null &&
				typeof preAttributes[rangeSizeKey] !== 'undefined' &&
				preAttributes[rangeSizeKey].hasOwnProperty('default')
			) {
				value = preAttributes[rangeSizeKey].default;
			}
		} else {
			if (
				value === null &&
				typeof preAttributes[rangeSizeKey + 'Unit'] !== 'undefined' &&
				preAttributes[rangeSizeKey + 'Unit'].hasOwnProperty('default')
			) {
				value = preAttributes[rangeSizeKey + 'Unit'].default;
			}
		}
		return value !== null ? value : '';
	};

	const sizeSetValue = (valueType = 'value', value = null) => {
		value = setValue(valueType, value);

		if (valueType === 'value') {
			props.setAttributes({ [rangeSizeKey]: value });
		} else {
			props.setAttributes({ [rangeSizeKey + 'Unit']: value });
		}

		if (args.hasOwnProperty('afterOnChange')) {
			args.afterOnChange(props);
		}
	};

	let unit = setValue('unit', props.attributes[rangeSizeKey + 'Unit']);
	let getRange = setValue('value', props.attributes[rangeSizeKey]);

	// Saved values may be a "34px"-style string or a bare number (attributes that were number-only before).
	const toRange = (val) => {
		const range = wpmozo_is_empty(val) ? NaN : parseFloat(String(val));
		return Number.isFinite(range) ? range : 0;
	};

	// A bare number has no unit of its own: show it with the stored unit (px when none is stored).
	const unitValue =
		typeof getRange === 'number' ? `${getRange}${! wpmozo_is_empty(unit) ? unit : 'px'}` : getRange;

	const defaultRange = toRange(getRange);

	const [state, setState] = useState({
		range: defaultRange,
	});

	const updateColSpacingRange = (val) => {
		setState({ ...state, range: toRange(val) });
	};

	const onChange = args.hasOwnProperty('onChange') ? args.onChange : sizeSetValue;

	const rangeControlProps = {};
	if ( args.min !== undefined ) rangeControlProps.min = args.min;
	if ( args.max !== undefined ) rangeControlProps.max = args.max;
	if ( args.step !== undefined ) rangeControlProps.step = args.step;

	// sliderOnlyLimits: min/max bound the slider only, so the number box accepts any value in any unit.
	const unitControlProps = { ...rangeControlProps };
	if ( args.sliderOnlyLimits ) {
		delete unitControlProps.min;
		delete unitControlProps.max;
	}

	const rangeControl = (
		<RangeControl
			key={`wpmozo-range-size-${rangeSizeKey}-range`}
			value={state.range}
			allowReset={false}
			withInputField={false}
			{...rangeControlProps}
			onChange={(newSpacing) => {
				const unit = jQuery(`.wpmozo-range-size-${rangeSizeKey}-size .components-unit-control__select`).val();
				const spacing = newSpacing + unit;
				sizeSetValue('value', spacing);
				updateColSpacingRange(spacing);
			}}
		/>
	);

	const unitControl = (
		<__experimentalUnitControl
			key={`wpmozo-range-size-${rangeSizeKey}-size`}
			value={unitValue}
			className={`wpmozo-range-size-${rangeSizeKey}-size`}
			{...unitControlProps}
			onChange={(newSpacing) => {
				const unit = jQuery(`.wpmozo-range-size-${rangeSizeKey}-size .components-unit-control__select`).val();
				sizeSetValue('value', newSpacing);
				sizeSetValue('unit', unit);
				updateColSpacingRange(newSpacing + unit);
			}}
			units={[
				{
				label: 'px',
				value: 'px'
				},
				{
				label: '%',
				value: '%'
				},
				{
				label: 'em',
				value: 'em'
				},
				{
				label: 'rem',
				value: 'rem'
				},
				{
				label: 'vw',
				value: 'vw'
				},
				{
				label: 'vh',
				value: 'vh'
				},
				{
				label: 'cqw',
				value: 'cqw'
				},
				{
				label: 'cqh',
				value: 'cqh'
				},
				{
				label: 'cqmin',
				value: 'cqmin'
				},
				{
				label: 'cqmax',
				value: 'cqmax'
				}
			]}
		/>
	);

	if (args.hasOwnProperty('withToolsPanel')) {
		return (
			<__experimentalToolsPanel
				label={args.label}
				resetAll={() => {
					const sizeRange = setValue('value', null);
					updateColSpacingRange(sizeRange);
					sizeSetValue('value', null);
					sizeSetValue('unit', 'px');
				}}
				key={`wpmozo-range-size${rangeSizeKey}-panel`}
				className={`wpmozo-range-size${rangeSizeKey}-panel`}
			>
				<__experimentalToolsPanelItem
					label={args.label}
					hasValue={() => true}
					isShownByDefault={true}
					onDeselect={() => {
						const sizeRange = setValue('value', null);
						updateColSpacingRange(sizeRange);
						sizeSetValue('value', null);
						sizeSetValue('unit', 'px');
					}}
					key={`wpmozo-range-size-${rangeSizeKey}-panel-item`}
					className={`wpmozo-range-size-${rangeSizeKey}-panel-item`}
				>
					{rangeControl}
					{unitControl}
				</__experimentalToolsPanelItem>
			</__experimentalToolsPanel>
		);
	}

	return (
		<BaseControl
			key={`wpmozo-range-size-${rangeSizeKey}-basecontrol`}
			label={args.label}
			className="wpmozo-range-size-basecontrol"
		>
			<div
				key={`wpmozo-range-size-${rangeSizeKey}-inner`}
				className="wpmozo-range-size-basecontrol-inner"
			>
				{rangeControl}
				{unitControl}
				<Button
					text={__('Reset', 'wpmozo-blocks-and-addons')}
					variant="secondary"
					onClick={() => {
						const sizeRange = setValue('value', null);
						updateColSpacingRange(sizeRange);
						sizeSetValue('value', null);
						sizeSetValue('unit', 'px');
					}}
				/>
			</div>
		</BaseControl>
	);
};

export default WpmozoRangeSize;