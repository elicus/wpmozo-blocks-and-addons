/**
 * Pattern preview inside the library window: the live preview (the pattern rendered as a real
 * front-end page in an iframe, so hover effects and scripts work; links are disabled by the page)
 * fills the panel, with the preview image shown until it loads and when there is no live page; the details and
 * availability show in an overlay that the "i" button opens and closes; the bar fixed at the bottom
 * holds Previous/Next and the main action. Back to patterns is in the window header (library-modal.js);
 * Back (or Escape) returns to the grid at the same card; Escape closes an open overlay first.
 */
import { __, sprintf } from '@wordpress/i18n';
import { Button, ExternalLink } from '@wordpress/components';
import { chevronLeft, chevronRight, info } from '@wordpress/icons';
import { getBlockType } from '@wordpress/blocks';
import {
	createInterpolateElement,
	useEffect,
	useRef,
	useState,
} from '@wordpress/element';
import Thumbnail from './thumbnail';
import { createLivePreview } from '../live-preview';
import { reasonAction, reasonMarkup, reasonMessage } from '../messages';

/**
 * The live preview page. The preview image stays underneath until the page has loaded.
 *
 * @param {Object} props       Props.
 * @param {string} props.url   Preview page URL.
 * @param {string} props.title Pattern title.
 */
function LiveFrame( { url, title } ) {
	const [ loaded, setLoaded ] = useState( false );
	return (
		<iframe
			className={ `wpmozo-library__preview-frame${
				loaded ? ' is-loaded' : ''
			}` }
			src={ url }
			title={ sprintf(
				/* translators: %s: pattern title. */
				__( 'Live preview of %s', 'wpmozo-blocks-and-addons' ),
				title
			) }
			// The page is the pattern as it will be inserted (validated on the server). Scripts must run for
			// hover effects, and the same origin lets fonts and block assets load without extra headers.
			sandbox="allow-scripts allow-same-origin"
			onLoad={ () => setLoaded( true ) }
		/>
	);
}

/**
 * URL of the pattern's live preview page, or null while it is being prepared or when it can't be
 * shown (the preview image stays).
 *
 * @param {Object} pattern Catalog item.
 * @return {?string} URL.
 */
function useLivePreviewUrl( pattern ) {
	const [ url, setUrl ] = useState( null );
	useEffect( () => {
		let current = true;
		setUrl( null );
		if ( pattern.live_preview ) {
			createLivePreview( pattern.id )
				.then( ( next ) => current && setUrl( next ) )
				.catch( () => {} );
		}
		return () => {
			current = false;
		};
	}, [ pattern.id, pattern.live_preview ] );
	return url;
}

/**
 * One availability reason. When the message names its action (the words in <a></a>) and the user
 * can take it, those words link where the preview's main button for that reason goes.
 *
 * @param {Object}  props            Props.
 * @param {string}  props.reason     Reason code.
 * @param {boolean} props.manage     Whether the user can manage the licence.
 * @param {Object}  props.links      Catalog context links.
 * @param {string}  props.licenseUrl Pro licence screen URL.
 */
function ReasonText( { reason, manage, links, licenseUrl } ) {
	const markup = reasonMarkup( reason, manage, links );
	const action = reasonAction( reason, manage, links, licenseUrl );
	if ( ! action || ! markup.includes( '<a>' ) ) {
		return reasonMessage( reason, manage, links );
	}
	return createInterpolateElement( markup, {
		a: action.external ? (
			<ExternalLink href={ action.href } />
		) : (
			<a href={ action.href } /> // eslint-disable-line jsx-a11y/anchor-has-content -- The text comes from the message.
		),
	} );
}

export default function Preview( {
	pattern,
	categoryLabel,
	manage,
	links = {},
	licenseUrl,
	isInserting,
	onInsert,
	onPrevious,
	onNext,
} ) {
	const toggle = useRef();
	const overlay = useRef();
	const liveUrl = useLivePreviewUrl( pattern );
	const { state, reasons } = pattern.availability;
	// The action for the main reason (the server sorts reasons, most actionable first).
	const action =
		state !== 'available'
			? reasonAction( reasons[ 0 ] || '', manage, links, licenseUrl )
			: null;
	// A pattern that can't be inserted opens with its details, so the reason is not hidden.
	const [ isOpen, setIsOpen ] = useState( state !== 'available' );
	useEffect( () => {
		setIsOpen( state !== 'available' );
		toggle.current?.focus();
	}, [ pattern.id ] ); // eslint-disable-line react-hooks/exhaustive-deps

	// A click outside the details closes them. The "i" button is left to its own toggle. Clicks in
	// the live preview's iframe never reach this document, so focus moving into it counts too.
	useEffect( () => {
		const node = overlay.current;
		if ( ! isOpen || ! node ) {
			return;
		}
		const doc = node.ownerDocument;
		const view = doc.defaultView;
		const onPointerDown = ( event ) => {
			if (
				! node.contains( event.target ) &&
				! toggle.current?.contains( event.target )
			) {
				setIsOpen( false );
			}
		};
		const onBlur = () => {
			// The iframe takes focus only after the window's blur event.
			view.setTimeout( () => {
				if ( doc.activeElement?.tagName === 'IFRAME' ) {
					setIsOpen( false );
				}
			} );
		};
		doc.addEventListener( 'pointerdown', onPointerDown, true );
		view.addEventListener( 'blur', onBlur );
		return () => {
			doc.removeEventListener( 'pointerdown', onPointerDown, true );
			view.removeEventListener( 'blur', onBlur );
		};
	}, [ isOpen ] );

	const blocks = pattern.blocks
		.map( ( name ) => getBlockType( name )?.title || name )
		.filter( ( title, index, all ) => all.indexOf( title ) === index );
	const plugins = Object.keys( pattern.requires?.plugins || {} );

	const detailsId = `wpmozo-library-details-${ pattern.id.replace(
		/[^a-z0-9-]/g,
		'-'
	) }`;

	return (
		<div
			className="wpmozo-library__preview"
			onKeyDown={ ( event ) => {
				// Escape closes the details first; a second Escape goes back to the grid.
				if ( event.key === 'Escape' && isOpen ) {
					event.stopPropagation();
					setIsOpen( false );
					toggle.current?.focus();
				}
			} }
		>
			<div className="wpmozo-library__preview-stage">
				<div className="wpmozo-library__preview-image">
					<Thumbnail
						image={ pattern.preview || pattern.thumbnail }
						eager
					/>
				</div>
				{ liveUrl && (
					<LiveFrame
						key={ liveUrl }
						url={ liveUrl }
						title={ pattern.title }
					/>
				) }
				<Button
					ref={ toggle }
					className={ `wpmozo-library__info-toggle${
						isOpen ? ' is-open' : ''
					}` }
					icon={ info }
					label={ __(
						'Pattern details',
						'wpmozo-blocks-and-addons'
					) }
					aria-expanded={ isOpen }
					aria-controls={ detailsId }
					onClick={ () => setIsOpen( ! isOpen ) }
				/>
				{ isOpen && (
					<div
						ref={ overlay }
						id={ detailsId }
						className="wpmozo-library__preview-info"
						role="region"
						aria-label={ __(
							'Pattern details',
							'wpmozo-blocks-and-addons'
						) }
					>
						<div className="wpmozo-library__card-heading">
							<h2>{ pattern.title }</h2>
							{ pattern.access === 'pro' && (
								<span className="wpmozo-library__badge is-pro">
									{ __( 'Pro', 'wpmozo-blocks-and-addons' ) }
								</span>
							) }
						</div>
						{ pattern.description && (
							<p>{ pattern.description }</p>
						) }
						<dl className="wpmozo-library__details">
							<dt>
								{ __( 'Category', 'wpmozo-blocks-and-addons' ) }
							</dt>
							<dd>{ categoryLabel }</dd>
							{ blocks.length > 0 && (
								<>
									<dt>
										{ __(
											'Blocks used',
											'wpmozo-blocks-and-addons'
										) }
									</dt>
									<dd>{ blocks.join( ', ' ) }</dd>
								</>
							) }
							{ plugins.length > 0 && (
								<>
									<dt>
										{ __(
											'Requires',
											'wpmozo-blocks-and-addons'
										) }
									</dt>
									<dd>
										{ plugins
											.map( ( plugin ) =>
												plugin === 'woocommerce'
													? 'WooCommerce'
													: plugin
											)
											.join( ', ' ) }
									</dd>
								</>
							) }
						</dl>
						{ state !== 'available' && (
							<div
								className={ `wpmozo-library__availability is-${ state }` }
							>
								{ reasons.map( ( reason ) => (
									<p key={ reason }>
										<ReasonText
											reason={ reason }
											manage={ manage }
											links={ links }
											licenseUrl={ licenseUrl }
										/>
									</p>
								) ) }
							</div>
						) }
						<p className="wpmozo-library__note">
							{ sprintf(
								/* translators: %s: pattern title. */
								__(
									'The preview shows “%s” in a default theme. After inserting, fonts follow your theme, and every colour, text and image can be edited.',
									'wpmozo-blocks-and-addons'
								),
								pattern.title
							) }
						</p>
					</div>
				) }
			</div>
			<div className="wpmozo-library__preview-bar">
				<div className="wpmozo-library__preview-nav">
					<Button
						icon={ chevronLeft }
						label={ __(
							'Previous pattern',
							'wpmozo-blocks-and-addons'
						) }
						onClick={ onPrevious }
						disabled={ ! onPrevious }
						accessibleWhenDisabled
					/>
					<Button
						icon={ chevronRight }
						label={ __(
							'Next pattern',
							'wpmozo-blocks-and-addons'
						) }
						onClick={ onNext }
						disabled={ ! onNext }
						accessibleWhenDisabled
					/>
				</div>
				<div className="wpmozo-library__preview-actions">
					{ state === 'available' && (
						<Button
							variant="primary"
							__next40pxDefaultSize
							onClick={ onInsert }
							isBusy={ isInserting }
							aria-disabled={ isInserting }
						>
							{ isInserting
								? __( 'Inserting…', 'wpmozo-blocks-and-addons' )
								: __(
										'Insert pattern',
										'wpmozo-blocks-and-addons'
								  ) }
						</Button>
					) }
					{ action && (
						<Button
							variant="primary"
							__next40pxDefaultSize
							href={ action.href }
							target={ action.external ? '_blank' : undefined }
							rel={
								action.external
									? 'noopener noreferrer'
									: undefined
							}
						>
							{ action.label }
						</Button>
					) }
				</div>
			</div>
		</div>
	);
}
