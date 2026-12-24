import $ from 'jquery';
import { wpmozoBnaGetBlocksFromEvent, wpmozoBnaRefreshScroll, wpmozoBnaObserveForRefresh } from '../../common/scroll-utils';

jQuery( document ).ready( function($) {

    function wpmozo_init_scroll_stack_cards( $blocks ){ 
        if ( $blocks.length > 0 ) {
            $blocks.each( function() {
                let thisObj = $( this );
                let wrapObj = thisObj.find( '.wpmozo-bna-scroll-stack-cards-wrapper' );
                if ( 'horizontal' === wrapObj.attr( 'data-layout' ) ) {
                    if ( wpmozoBnaIsLargeScreen() ) {
                        wpmozoBnaInitHorizontalScrollStackCards( thisObj );
                    } else {
                        wrapObj.find( '.wp-block-wpmozo-scroll-stack-cards-item' ).css( {
                            width    : '100%',
                            position : 'relative',
                            left     : 'auto'
                        } );
                    }
                } else {
                    if ( wpmozoBnaIsLargeScreen() ) {
                        wpmozoBnaInitVerticalScrollStackCards( thisObj );
                    }
                }
            } );

            // On windows resize (bound once, even when re-initialised from the editor).
            $( window ).off( 'resize.wpmozoBnaScrollStackCards' ).on( 'resize.wpmozoBnaScrollStackCards', () => {
                $( document ).find('.wp-block-wpmozo-scroll-stack-cards').each( function() {
                    let thisObj = $( this );
                    let wrapObj = thisObj.find( '.wpmozo-bna-scroll-stack-cards-wrapper' );
                    if ( 'horizontal' === wrapObj.attr( 'data-layout' ) ) {
                        if ( wpmozoBnaIsLargeScreen() ) {
                            wpmozoBnaInitHorizontalScrollStackCards( thisObj );
                        } else {
                            wrapObj.find( '.wp-block-wpmozo-scroll-stack-cards-item' ).css( {
                                width    : '100%',
                                position : 'relative',
                                left     : 'auto'
                            } );
                        }
                    } else {
                        if ( wpmozoBnaIsLargeScreen() ) {
                            wpmozoBnaInitVerticalScrollStackCards( thisObj );
                        } else {
                            // Kill if already init.
                            wpmozoBnaKillScrollStackCards( wrapObj );
                            wrapObj.css( {
                                height: 'auto'
                            } );
                        }
                    }
                } );
            } );

        }
    }

    wpmozo_init_scroll_stack_cards( $( '.wp-block-wpmozo-scroll-stack-cards' ) );

    // Editor: re-init only the block whose props changed.
    window.addEventListener('WPMozoScrollStackCardsPropsChanged', ( event ) => {
        wpmozo_init_scroll_stack_cards( wpmozoBnaGetBlocksFromEvent( event, '.wp-block-wpmozo-scroll-stack-cards' ) );
    });
} ); // Document ready over.

// Init vertical scroll stack cards.
function wpmozoBnaInitVerticalScrollStackCards(thisObj) {
    let viewportHeight = window.innerHeight;
    let $wrapper = thisObj.find('.wpmozo-bna-scroll-stack-cards-wrapper');
    let items = $wrapper.find('.wp-block-wpmozo-scroll-stack-cards-item');

    wpmozoBnaKillScrollStackCards( $wrapper );
    items.css({ height: '', width: '' });

    $wrapper.css({
        height: "auto",
        width: "100%",
        overflow: "hidden"
    });

    let fullHeights = items.map((index, element) => element.scrollHeight).get();
    let collapsedHeights = fullHeights.map((h, i) => i === items.length - 1 ? h : 60);

    let collapsedTotal = collapsedHeights.reduce((acc, h) => acc + h, 0);
    let fullTotal = fullHeights.reduce((acc, h) => acc + h, 0);
    let totalScroll = fullTotal - collapsedTotal;
    if (totalScroll < viewportHeight * 1.5) {
        totalScroll = viewportHeight * 1.5;
    }

    let sectionHeight = collapsedTotal + totalScroll + 250;
    $wrapper.css('height', `${sectionHeight}px`);

    const startPosition = $wrapper.attr('data-animation_start_element_pos') || 'top';
    const viewportPosition = $wrapper.attr('data-animation_start_viewport_pos') || 'top';

    // Height each card shrinks to (the last card keeps its height).
    let targetHeights = [];
    items.each((i, item) => {
        if (i !== items.length - 1) {
            let icon = item.querySelector('.wpmozo-bna-scroll-stack-cards-icon-wrapper');
            let title = item.querySelector('.wpmozo-bna-scroll-stack-cards-title-wrap');
            let contentWrapper = item.querySelector('.wpmozo-bna-scroll-stack-cards-content-wrapper');

            let targetHeight = 60;
            if (title) {
                let iconHeight = icon ? icon.offsetHeight : 0;
                let titleHeight = title ? title.offsetHeight : 0;
                let itemPaddingTop = parseFloat(window.getComputedStyle(item).paddingTop) || 0;
                let contentPaddingTop = contentWrapper
                    ? parseFloat(window.getComputedStyle(contentWrapper).paddingTop) || 0
                    : 0;

                targetHeight = iconHeight + titleHeight + itemPaddingTop + contentPaddingTop;
            }

            targetHeights[i] = targetHeight;
        }
    });

    // The cards shrink one after another, each over an equal part of the scroll, easing out.
    const cardCount = items.length - 1;
    const watcher = window.wpmozoBnaScroll.create({
        trigger: $wrapper[0],
        start: `${startPosition} ${viewportPosition}`,
        end: `+=${totalScroll}`,
        scrub: 1.1,
        pin: $wrapper.find('.wpmozo-bna-scroll-stack-cards-items')[0],
        pinSpacing: true,
        measureAtStart: true,
        onProgress: (progress) => {
            items.each((i, item) => {
                if (i === items.length - 1) {
                    return;
                }
                const cardDone = Math.min(1, Math.max(0, progress * cardCount - i)),
                    eased      = 1 - (1 - cardDone) * (1 - cardDone);
                item.style.height = fullHeights[i] + (targetHeights[i] - fullHeights[i]) * eased + 'px';
            });
        }
    });
    $wrapper.data('wpmozoBnaScroll', watcher);

    wpmozoBnaObserveForRefresh( $wrapper[0] );
    wpmozoBnaRefreshScroll();

}


// Init horizontal scroll stack cards.
function wpmozoBnaInitHorizontalScrollStackCards( thisObj ) {
    let $wrapper        = thisObj.find( '.wpmozo-bna-scroll-stack-cards-wrapper' ),
        $cardsContainer = $wrapper.find( '.wpmozo-bna-scroll-stack-cards-items' ),
        $panels         = $cardsContainer.find( '.wp-block-wpmozo-scroll-stack-cards-item' ),
        totalPanels     = $panels.length,
        initialVisible  = 3,
        wrapperWidth    = $wrapper.outerWidth(),
        fullPanelWidth  = wrapperWidth / initialVisible;

    // Kill if already init.
    wpmozoBnaKillScrollStackCards( $wrapper );

    $cardsContainer.css( {
        display  : "flex",
        position : "relative",
        width    : "max-content"
    } );
    $wrapper.css({ height: "auto", overflow: "hidden" });

    $panels.css( {
        width: fullPanelWidth,
        flexShrink: 0
    } );

    const scrollLength     = ( totalPanels - initialVisible + 1 ) * fullPanelWidth;
    const startPosition    = $wrapper.attr( 'data-animation_start_element_pos' ) || 'top';
    const viewportPosition = $wrapper.attr( 'data-animation_start_viewport_pos' ) || 'top';
    const collapsedWidth   = parseInt( $wrapper.attr( 'data-collapsed_width' ), 10 ) || 200;

    /*
     * Steps of the animation, in order. Each step lasts `length` (in the same units for all steps)
     * and moves every panel from its width at the end of the previous step to `widths`.
     * Steps 1..n: the three open panels move one place to the right (linear).
     * Last step: every panel collapses and the last one opens (easing out).
     */
    const steps = [];
    for ( let step = 1; step <= totalPanels - initialVisible; step++ ) {
        steps.push( {
            length: 0.5,
            ease: ( done ) => done,
            widths: $panels.map( ( index ) => {
                if ( index >= step && index < step + initialVisible ) {
                    return fullPanelWidth;
                }
                return collapsedWidth;
            } ).get()
        } );
    }
    steps.push( {
        length: 0.8,
        ease: ( done ) => 1 - Math.pow( 1 - done, 3 ),
        widths: $panels.map( ( index ) => {
            if ( index === totalPanels - 1 ) {
                const collapsedTotal = ( totalPanels - 1 ) * collapsedWidth;
                return Math.max( collapsedWidth, wrapperWidth - collapsedTotal );
            }
            return collapsedWidth;
        } ).get()
    } );
    const totalLength = steps.reduce( ( sum, step ) => sum + step.length, 0 );

    const watcher = window.wpmozoBnaScroll.create( {
        trigger: $wrapper[0],
        start: `${startPosition} ${viewportPosition}`,
        end: `+=${scrollLength}`,
        scrub: 1.5,
        pin: true,
        measureAtStart: true,
        onProgress: ( progress ) => {
            const time = progress * totalLength;
            let widths = $panels.map( () => fullPanelWidth ).get(),
                stepStart = 0;

            for ( const step of steps ) {
                const done = Math.min( 1, Math.max( 0, ( time - stepStart ) / step.length ) );
                if ( 0 === done ) {
                    break;
                }
                widths = widths.map( ( width, index ) => width + ( step.widths[ index ] - width ) * step.ease( done ) );
                stepStart += step.length;
            }

            $panels.each( ( index, el ) => {
                el.style.width = widths[ index ] + 'px';
            } );
        }
    } );
    $wrapper.data( 'wpmozoBnaScroll', watcher );

    wpmozoBnaObserveForRefresh( $wrapper[0] );
    wpmozoBnaRefreshScroll();
}

// Stop the scroll watcher of an earlier init of this block, if any.
function wpmozoBnaKillScrollStackCards( $wrapper ) {
    const watcher = $wrapper.data( 'wpmozoBnaScroll' );
    if ( watcher ) {
        watcher.kill();
        $wrapper.removeData( 'wpmozoBnaScroll' );
    }
}

// Check is large screen.
function wpmozoBnaIsLargeScreen() {
    return window.innerWidth > 980;
}
