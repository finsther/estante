import {render} from '@testing-library/react';
import {beforeEach, expect, it, vi} from 'vitest';
import * as motion from '../../components/prefers-reduced-motion';
import {GameCover} from '../games/game-cover';
import {useCoverEntrance} from './use-cover-entrance';

const prefersReducedMotion = vi.spyOn(motion, 'prefersReducedMotion');
const animate = vi.fn<(keyframes: Keyframe[]) => Pick<Animation, 'cancel'>>();

function DetailsCover({hasEntrance}: {hasEntrance: boolean}) {
  const coverReference = useCoverEntrance(1, hasEntrance);
  return <GameCover ref={coverReference} gameName="Hades" coverUrl={null} />;
}

function openDetails({cardOf, hasEntrance = true}: {cardOf: number; hasEntrance?: boolean}): void {
  render(<GameCover gameName="Hades" coverUrl={null} detailsOrigin={cardOf} />);
  render(<DetailsCover hasEntrance={hasEntrance} />);
}

// jsdom has no layout: the card is half as wide as the cover of Detalles.
beforeEach(() => {
  animate.mockReset().mockReturnValue({cancel: vi.fn()});
  prefersReducedMotion.mockReturnValue(false);
  Element.prototype.animate = animate as unknown as typeof Element.prototype.animate;
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    return this.hasAttribute('data-cover-of-game')
      ? new DOMRect(500, 300, 200, 300)
      : new DOMRect(100, 80, 400, 600);
  });
});

it('grows the cover from the card of the game', () => {
  openDetails({cardOf: 1});

  expect(animate.mock.calls[0]?.[0][0]).toMatchObject({
    transform: 'translate(400px, 220px) scale(0.5)',
  });
});

it('raises the cover when the game has no card on the screen', () => {
  openDetails({cardOf: 2});

  expect(animate).toHaveBeenCalledOnce();
  expect(animate.mock.calls[0]?.[0][0]).toEqual({opacity: 0, transform: 'translateY(24px)'});
});

it('leaves the cover in its place when coming back from the editor', () => {
  openDetails({cardOf: 1, hasEntrance: false});

  expect(animate).not.toHaveBeenCalled();
});

it('leaves the cover in its place without motion', () => {
  prefersReducedMotion.mockReturnValue(true);

  openDetails({cardOf: 1});

  expect(animate).not.toHaveBeenCalled();
});
