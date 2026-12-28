import {describe, expect, it} from 'vitest';
import {
  advanceTank,
  createTankMotion,
  EMPTY_LEVEL,
  finishTank,
  isTankStill,
  pour,
  touch,
  type TankMotion,
} from './liquid-motion';

function advanceFrames(tank: TankMotion, seconds: number, framesPerSecond: number): void {
  for (let frame = 0; frame < seconds * framesPerSecond; frame += 1) {
    advanceTank(tank, 1 / framesPerSecond);
  }
}

describe('liquid motion', () => {
  it('rises to its level and comes to rest', () => {
    const tank = createTankMotion();

    pour(tank, {total: 0.6, shown: 0.4});
    expect(isTankStill(tank)).toBe(false);
    advanceFrames(tank, 6, 60);

    expect(tank.total.value).toBeCloseTo(0.6, 2);
    expect(tank.shown.value).toBeCloseTo(0.4, 2);
    expect(isTankStill(tank)).toBe(true);
  });

  it('moves the same on a slow computer as on a fast one', () => {
    const slow = createTankMotion();
    const fast = createTankMotion();

    pour(slow, {total: 0.8, shown: 0.8});
    pour(fast, {total: 0.8, shown: 0.8});
    advanceFrames(slow, 0.2, 20);
    advanceFrames(fast, 0.2, 120);

    expect(slow.shown.value).toBeCloseTo(fast.shown.value, 5);
  });

  it('goes on from where it is when its level changes halfway', () => {
    const tank = createTankMotion();
    pour(tank, {total: 0.8, shown: 0.8});
    advanceFrames(tank, 0.15, 60);
    const {value, velocity} = tank.shown;

    pour(tank, {total: 0.8, shown: 0.2});

    expect(tank.shown).toEqual({value, velocity, target: 0.2});
  });

  it('waits for its turn to fill', () => {
    const tank = createTankMotion();

    pour(tank, {total: 0.5, shown: 0.5}, 0.1);
    advanceFrames(tank, 0.05, 60);
    expect(tank.shown.value).toBe(EMPTY_LEVEL);
    advanceFrames(tank, 6, 60);

    expect(tank.shown.value).toBeCloseTo(0.5, 2);
  });

  it('ripples when touched, without changing its level', () => {
    const tank = createTankMotion();
    pour(tank, {total: 0.5, shown: 0.5});
    finishTank(tank);

    touch(tank);
    advanceFrames(tank, 0.2, 60);

    expect(tank.swell).toBeGreaterThan(0.1);
    expect(tank.shown.value).toBe(0.5);
  });

  it('is at its level at once for whoever asks for no motion', () => {
    const tank = createTankMotion();

    pour(tank, {total: 0.5, shown: 0.3}, 0.1);
    finishTank(tank);

    expect(tank.total.value).toBe(0.5);
    expect(tank.shown.value).toBe(0.3);
    expect(isTankStill(tank)).toBe(true);
  });
});
