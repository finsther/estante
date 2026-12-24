import {describe, expect, it} from 'vitest';
import {isEpicGame} from './is-epic-game';

function product(categories: readonly string[], changes = {}) {
  return {appName: 'Celeste', categories, compatibleApps: [], ...changes};
}

describe('isEpicGame', () => {
  it.each([
    [['public', 'games', 'applications']],
    [['public', 'addons', 'addons/launchable']],
    [[]],
  ])('takes %j as a game', categories => {
    expect(isEpicGame(product(categories))).toBe(true);
  });

  it.each([
    [['public', 'addons', 'applications']],
    [['addons/durable']],
    [['public', 'engines']],
    [['plugins/engine']],
  ])('leaves out %j', categories => {
    expect(isEpicGame(product(categories))).toBe(false);
  });

  it('leaves out Unreal Engine and what is made for it, whatever their categories', () => {
    expect(isEpicGame(product([], {appName: 'UE_5.8'}))).toBe(false);
    expect(isEpicGame(product([], {compatibleApps: ['UE_5.7', 'UE_5.8']}))).toBe(false);
  });
});
