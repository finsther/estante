import {useLayoutEffect, useRef, type RefObject} from 'react';
import {easingToken} from '../../components/easing-token';
import {prefersReducedMotion} from '../../components/prefers-reduced-motion';

const MOVE_DURATION_IN_MILLISECONDS = 500;
const ENTER_DURATION_IN_MILLISECONDS = 300;

interface Place {
  readonly left: number;
  readonly top: number;
}

interface Layout {
  readonly scrollTop: number;
  readonly places: ReadonlyMap<HTMLElement, Place>;
}

function layoutOf(grid: HTMLElement, scrollContainer: HTMLElement): Layout {
  const cards = [...grid.children].filter(card => card instanceof HTMLElement);
  return {
    scrollTop: scrollContainer.scrollTop,
    // Offsets leave out transforms, so they tell where a card rests even while it still moves.
    places: new Map(
      cards.map(card => [
        card,
        {left: card.offsetLeft - grid.offsetLeft, top: card.offsetTop - grid.offsetTop},
      ]),
    ),
  };
}

function placeOnScreen(
  card: HTMLElement,
  {places, scrollTop}: Layout,
  visibleHeight: number,
): Place | undefined {
  const place = places.get(card);
  if (place === undefined) {
    return undefined;
  }
  const top = place.top - scrollTop;
  return top < visibleHeight && top + card.offsetHeight > 0 ? {left: place.left, top} : undefined;
}

function movementInProgress(card: HTMLElement): Place {
  const [left = 0, top = 0] = getComputedStyle(card)
    .translate.split(' ')
    .map(distance => Number.parseFloat(distance) || 0);
  return {left, top};
}

function moveCards(
  grid: HTMLElement,
  previousLayout: Layout,
  layout: Layout,
  visibleHeight: number,
): void {
  const appearingCards: HTMLElement[] = [];
  const startingPoints = new Map<HTMLElement, Place>();
  for (const card of layout.places.keys()) {
    const place = placeOnScreen(card, layout, visibleHeight);
    const previousPlace = placeOnScreen(card, previousLayout, visibleHeight);
    if (place === undefined) {
      continue;
    }
    if (previousPlace === undefined) {
      appearingCards.push(card);
    } else if (previousPlace.left !== place.left || previousPlace.top !== place.top) {
      const movement = movementInProgress(card);
      startingPoints.set(card, {
        left: previousPlace.left + movement.left - place.left,
        top: previousPlace.top + movement.top - place.top,
      });
    }
  }

  const slideTiming = {
    duration: MOVE_DURATION_IN_MILLISECONDS,
    easing: easingToken(grid, '--md-sys-motion-spring-default'),
  };
  const appearTiming = {
    duration: ENTER_DURATION_IN_MILLISECONDS,
    easing: easingToken(grid, '--md-sys-motion-easing-emphasized-decelerate'),
  };
  for (const [card, {left, top}] of startingPoints) {
    card.animate(
      [{translate: `${String(left)}px ${String(top)}px`}, {translate: '0px 0px'}],
      slideTiming,
    );
  }
  for (const card of appearingCards) {
    card.animate([{opacity: 0, scale: 0.9}, {}], appearTiming);
  }
}

function followCards(grid: HTMLElement, scrollContainer: HTMLElement): () => void {
  let layout: Layout | undefined;

  function rememberLayout(): void {
    layout = layoutOf(grid, scrollContainer);
  }

  function rememberScroll(): void {
    if (layout !== undefined) {
      layout = {...layout, scrollTop: scrollContainer.scrollTop};
    }
  }

  // React Aria draws the cards after the grid itself, so only the document tells when the change is complete.
  const cardObserver = new MutationObserver(() => {
    const previousLayout = layout;
    layout = layoutOf(grid, scrollContainer);
    if (previousLayout !== undefined && !prefersReducedMotion()) {
      moveCards(grid, previousLayout, layout, scrollContainer.clientHeight);
    }
  });
  const sizeObserver = new ResizeObserver(rememberLayout);
  cardObserver.observe(grid, {childList: true});
  sizeObserver.observe(grid);
  scrollContainer.addEventListener('scroll', rememberScroll, {passive: true});
  return () => {
    cardObserver.disconnect();
    sizeObserver.disconnect();
    scrollContainer.removeEventListener('scroll', rememberScroll);
  };
}

/*
 * Slides the cards to their new places when the games change. Only what is on screen moves: a card that comes from
 * outside appears in its place instead of crossing the whole window.
 */
export function useCardMovement(): RefObject<HTMLDivElement | null> {
  const gridReference = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const grid = gridReference.current;
    const scrollContainer = grid?.parentElement;
    return grid && scrollContainer ? followCards(grid, scrollContainer) : undefined;
  }, []);

  return gridReference;
}
