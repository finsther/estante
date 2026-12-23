import {describe, expect, it} from 'vitest';
import type {Achievement} from '../../../shared/model/achievement';
import {groupAchievements, isConcealed, isRare} from './achievement-groups';

function achievementWith(changes: Partial<Achievement>): Achievement {
  return {
    id: 'ID',
    name: 'Nombre',
    description: null,
    isHidden: false,
    isRevealed: false,
    markedAt: null,
    steamUnlock: null,
    playerPercentage: null,
    ...changes,
  };
}

const markedAt = new Date('2026-12-20T20:00:00Z');

describe('isConcealed', () => {
  it.each([
    [{isHidden: true}, true],
    [{isHidden: true, isRevealed: true}, false],
    [{isHidden: true, markedAt}, false],
    [{isHidden: true, steamUnlock: {unlockedAt: null}}, false],
    [{isHidden: false}, false],
  ])('for %o is %s', (changes, expected) => {
    expect(isConcealed(achievementWith(changes))).toBe(expected);
  });
});

describe('isRare', () => {
  it.each([
    [{playerPercentage: 10}, true],
    [{playerPercentage: 0}, true],
    [{playerPercentage: 10.1}, false],
    [{playerPercentage: null}, false],
    [{playerPercentage: 2, isHidden: true}, false],
    [{playerPercentage: 2, isHidden: true, isRevealed: true}, true],
  ])('for %o is %s', (changes, expected) => {
    expect(isRare(achievementWith(changes))).toBe(expected);
  });
});

describe('groupAchievements', () => {
  it('puts what was achieved first and the hidden ones last, each in one group', () => {
    const revealed = achievementWith({id: 'REVEALED', isHidden: true, isRevealed: true});
    const pending = achievementWith({id: 'PENDING'});
    const wasHidden = achievementWith({id: 'WAS_HIDDEN', isHidden: true, markedAt});

    expect(groupAchievements([revealed, pending, wasHidden])).toEqual({
      all: [wasHidden, pending, revealed],
      pending: [pending],
      achieved: [wasHidden],
      hidden: [revealed],
    });
  });
});
