import {describe, expect, it} from 'vitest';
import {closestInDirection, type Bounds, type Direction} from './spatial-navigation';

function box(left: number, top: number, width: number, height: number): Bounds {
  return {left, top, right: left + width, bottom: top + height};
}

const home = {
  search: box(220, 50, 820, 95),
  homeDestination: box(48, 650, 96, 80),
  libraryDestination: box(48, 765, 96, 80),
  play: box(220, 806, 272, 110),
  details: box(514, 820, 233, 82),
  firstCover: box(212, 1024, 260, 390),
  secondCover: box(515, 1060, 235, 375),
};
type HomeElement = keyof typeof home;

function closestAtHome(origin: HomeElement, direction: Direction): HomeElement | undefined {
  const candidates = (Object.keys(home) as HomeElement[]).filter(name => name !== origin);
  return closestInDirection(home[origin], direction, candidates, name => home[name]);
}

describe('closestInDirection', () => {
  it.each<[HomeElement, Direction, HomeElement | undefined]>([
    ['homeDestination', 'right', 'play'],
    ['homeDestination', 'down', 'libraryDestination'],
    ['play', 'right', 'details'],
    ['play', 'left', 'libraryDestination'],
    ['play', 'up', 'search'],
    ['play', 'down', 'firstCover'],
    ['secondCover', 'up', 'details'],
    ['secondCover', 'left', 'firstCover'],
    ['secondCover', 'right', undefined],
    ['search', 'up', undefined],
  ])('from %s, %s leads to %s', (origin, direction, expected) => {
    expect(closestAtHome(origin, direction)).toBe(expected);
  });

  it('prefers the element straight ahead when several are as near', () => {
    const cards = [box(0, 200, 100, 100), box(116, 200, 100, 100), box(232, 200, 100, 100)];
    expect(closestInDirection(box(120, 84, 100, 100), 'down', cards, card => card)).toBe(cards[1]);
  });
});
