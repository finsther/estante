import {useCallback, type RefCallback} from 'react';
import {easingToken} from '../../components/easing-token';
import {prefersReducedMotion} from '../../components/prefers-reduced-motion';

const MOVE_DURATION_IN_MILLISECONDS = 500;
const ENTER_DURATION_IN_MILLISECONDS = 300;

const startOfAppearance = {
  grow: {opacity: 0, scale: 0.9},
  fade: {opacity: 0},
} as const;

type Appearance = keyof typeof startOfAppearance;

interface Place {
  readonly left: number;
  readonly top: number;
}

interface Layout {
  readonly scrollTop: number;
  readonly places: ReadonlyMap<HTMLElement, Place>;
}

function layoutOf(list: HTMLElement, scrollContainer: HTMLElement): Layout {
  const items = [...list.children].filter(item => item instanceof HTMLElement);
  return {
    scrollTop: scrollContainer.scrollTop,
    // Offsets leave out transforms, so they tell where a item rests even while it still moves.
    places: new Map(
      items.map(item => [
        item,
        {left: item.offsetLeft - list.offsetLeft, top: item.offsetTop - list.offsetTop},
      ]),
    ),
  };
}

function placeOnScreen(
  item: HTMLElement,
  {places, scrollTop}: Layout,
  visibleHeight: number,
): Place | undefined {
  const place = places.get(item);
  if (place === undefined) {
    return undefined;
  }
  const top = place.top - scrollTop;
  return top < visibleHeight && top + item.offsetHeight > 0 ? {left: place.left, top} : undefined;
}

function movementInProgress(item: HTMLElement): Place {
  const [left = 0, top = 0] = getComputedStyle(item)
    .translate.split(' ')
    .map(distance => Number.parseFloat(distance) || 0);
  return {left, top};
}

function moveItems(
  list: HTMLElement,
  previousLayout: Layout,
  layout: Layout,
  visibleHeight: number,
  appearance: Appearance,
): void {
  const appearingItems: HTMLElement[] = [];
  const startingPoints = new Map<HTMLElement, Place>();
  for (const item of layout.places.keys()) {
    const place = placeOnScreen(item, layout, visibleHeight);
    const previousPlace = placeOnScreen(item, previousLayout, visibleHeight);
    if (place === undefined) {
      continue;
    }
    if (previousPlace === undefined) {
      appearingItems.push(item);
    } else if (previousPlace.left !== place.left || previousPlace.top !== place.top) {
      const movement = movementInProgress(item);
      startingPoints.set(item, {
        left: previousPlace.left + movement.left - place.left,
        top: previousPlace.top + movement.top - place.top,
      });
    }
  }

  const slideTiming = {
    duration: MOVE_DURATION_IN_MILLISECONDS,
    easing: easingToken(list, '--md-sys-motion-spring-default'),
  };
  const appearTiming = {
    duration: ENTER_DURATION_IN_MILLISECONDS,
    easing: easingToken(list, '--md-sys-motion-easing-emphasized-decelerate'),
  };
  for (const [item, {left, top}] of startingPoints) {
    item.animate(
      [{translate: `${String(left)}px ${String(top)}px`}, {translate: '0px 0px'}],
      slideTiming,
    );
  }
  for (const item of appearingItems) {
    item.animate([startOfAppearance[appearance], {}], appearTiming);
  }
}

function followItems(
  list: HTMLElement,
  scrollContainer: HTMLElement,
  appearance: Appearance,
): () => void {
  let layout: Layout | undefined;

  function rememberLayout(): void {
    layout = layoutOf(list, scrollContainer);
  }

  function rememberScroll(): void {
    if (layout !== undefined) {
      layout = {...layout, scrollTop: scrollContainer.scrollTop};
    }
  }

  // React Aria draws the games after the list itself, so only the document tells when the change is complete.
  const itemObserver = new MutationObserver(() => {
    const previousLayout = layout;
    layout = layoutOf(list, scrollContainer);
    if (previousLayout !== undefined && !prefersReducedMotion()) {
      moveItems(list, previousLayout, layout, scrollContainer.clientHeight, appearance);
    }
  });
  const sizeObserver = new ResizeObserver(rememberLayout);
  itemObserver.observe(list, {childList: true});
  sizeObserver.observe(list);
  scrollContainer.addEventListener('scroll', rememberScroll, {passive: true});
  return () => {
    itemObserver.disconnect();
    sizeObserver.disconnect();
    scrollContainer.removeEventListener('scroll', rememberScroll);
  };
}

function scrollContainerOf(element: HTMLElement): HTMLElement | null {
  let container = element.parentElement;
  while (container !== null && getComputedStyle(container).overflowY !== 'auto') {
    container = container.parentElement;
  }
  return container;
}

/*
 * Slides the cards or rows to their new places when the games change. Only what is on screen moves: a game that comes
 * from outside appears in its place instead of crossing the whole window.
 */
export function useGameMovement(appearance: Appearance): RefCallback<HTMLElement> {
  return useCallback(
    list => {
      const scrollContainer = list === null ? null : scrollContainerOf(list);
      return list && scrollContainer ? followItems(list, scrollContainer, appearance) : undefined;
    },
    [appearance],
  );
}
