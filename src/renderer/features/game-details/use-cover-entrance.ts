import {useLayoutEffect, useRef, type RefObject} from 'react';
import {easingToken} from '../../components/easing-token';
import {prefersReducedMotion} from '../../components/prefers-reduced-motion';
import {coverSelector} from '../games/game-cover';

const GROW_DURATION_IN_MILLISECONDS = 500;
// As long as Detalles takes to cover the screen behind it.
const BACKDROP_DURATION_IN_MILLISECONDS = 200;
const RISE_DURATION_IN_MILLISECONDS = 400;

function isOnScreen({width, top, right, bottom, left}: DOMRect): boolean {
  return (
    width > 0 && bottom > 0 && right > 0 && top < window.innerHeight && left < window.innerWidth
  );
}

function growFrom(origin: Element, cover: Element): Animation[] {
  const originBounds = origin.getBoundingClientRect();
  const bounds = cover.getBoundingClientRect();
  const left = originBounds.left - bounds.left;
  const top = originBounds.top - bounds.top;
  const timing = {
    duration: GROW_DURATION_IN_MILLISECONDS,
    easing: easingToken(cover, '--md-sys-motion-easing-emphasized'),
  };
  return [
    cover.animate(
      [
        {
          transformOrigin: 'top left',
          transform: `translate(${String(left)}px, ${String(top)}px) scale(${String(originBounds.width / bounds.width)})`,
        },
        {transformOrigin: 'top left', transform: 'none'},
      ],
      timing,
    ),
    // The cover has left its card, so it must not be seen in both places.
    origin.animate([{opacity: 0}, {opacity: 0}], BACKDROP_DURATION_IN_MILLISECONDS),
  ];
}

function rise(cover: Element): Animation[] {
  return [
    cover.animate([{opacity: 0, transform: 'translateY(24px)'}, {}], {
      duration: RISE_DURATION_IN_MILLISECONDS,
      easing: easingToken(cover, '--md-sys-motion-easing-emphasized-decelerate'),
    }),
  ];
}

// Grows the cover of Detalles from the one on the screen behind it, or raises it when there is none.
export function useCoverEntrance(
  gameId: number,
  hasEntrance: boolean,
): RefObject<HTMLSpanElement | null> {
  const coverReference = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const cover = coverReference.current;
    if (!hasEntrance || cover === null || prefersReducedMotion()) {
      return;
    }
    const origin = [...document.querySelectorAll(coverSelector(gameId))].find(candidate =>
      isOnScreen(candidate.getBoundingClientRect()),
    );
    const isCoverShown = cover.getBoundingClientRect().width > 0;
    const animations = origin && isCoverShown ? growFrom(origin, cover) : rise(cover);
    return () => {
      for (const animation of animations) {
        animation.cancel();
      }
    };
  }, [gameId, hasEntrance]);

  return coverReference;
}
