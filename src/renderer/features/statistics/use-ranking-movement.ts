import {useLayoutEffect, useRef, type RefObject} from 'react';
import {prefersReducedMotion} from '../../components/prefers-reduced-motion';

const MOVE_DURATION_IN_MILLISECONDS = 600;
const ENTER_DURATION_IN_MILLISECONDS = 400;
const ENTER_STAGGER_IN_MILLISECONDS = 40;
const lastStaggeredRank = 5;

interface Place {
  readonly top: number;
  readonly coverWidth: number;
  readonly coverHeight: number;
}

interface MovingRow {
  readonly rowReference: RefObject<HTMLLIElement | null>;
  readonly coverReference: RefObject<HTMLSpanElement | null>;
}

function easingToken(element: Element, name: string): string {
  return getComputedStyle(element).getPropertyValue(name).trim();
}

/*
 * Slides a row from its old place in the ranking to the new one. React moves the element itself, so the
 * list keeps the order of the ranking for the keyboard and screen readers, but a CSS transition would restart.
 */
export function useRankingMovement(rank: number): MovingRow {
  const rowReference = useRef<HTMLLIElement>(null);
  const coverReference = useRef<HTMLSpanElement>(null);
  const placeReference = useRef<Place>(undefined);

  useLayoutEffect(() => {
    const row = rowReference.current;
    const cover = coverReference.current;
    if (row === null || cover === null) {
      return;
    }
    const previousPlace = placeReference.current;
    // Offsets leave out transforms, so they tell where the row rests even while it still moves.
    const place = {
      top: row.offsetTop,
      coverWidth: cover.offsetWidth,
      coverHeight: cover.offsetHeight,
    };
    placeReference.current = place;
    if (prefersReducedMotion()) {
      return;
    }
    if (previousPlace === undefined) {
      row.animate([{opacity: 0, transform: 'translateY(24px)'}, {}], {
        duration: ENTER_DURATION_IN_MILLISECONDS,
        delay: Math.min(rank, lastStaggeredRank) * ENTER_STAGGER_IN_MILLISECONDS,
        easing: easingToken(row, '--md-sys-motion-easing-emphasized-decelerate'),
        fill: 'backwards',
      });
      return;
    }
    if (previousPlace.top === place.top) {
      return;
    }
    const movement = {
      duration: MOVE_DURATION_IN_MILLISECONDS,
      easing: easingToken(row, '--md-sys-motion-spring-default'),
    };
    row.animate(
      [{transform: `translateY(${String(previousPlace.top - place.top)}px)`}, {}],
      movement,
    );
    if (previousPlace.coverWidth !== place.coverWidth) {
      cover.animate(
        [
          {
            width: `${String(previousPlace.coverWidth)}px`,
            height: `${String(previousPlace.coverHeight)}px`,
          },
          {},
        ],
        movement,
      );
    }
  }, [rank]);

  return {rowReference, coverReference};
}
