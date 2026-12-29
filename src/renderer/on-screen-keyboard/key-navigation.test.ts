import {expect, it} from 'vitest';
import type {Direction} from '../gamepad/spatial-navigation';
import {keyRows, type KeyPage, type KeyPosition} from './key-layout';
import {nextKeyPosition} from './key-navigation';

function keyNameAfter(start: KeyPosition, ...directions: Direction[]): string | undefined {
  const rows = keyRows('letters', false);
  const {row, index} = directions.reduce<KeyPosition>(
    (position, direction) => nextKeyPosition(rows, position, direction),
    start,
  );
  const key = rows[row]?.[index];
  return key && ('character' in key ? key.character : key.action);
}

const g = {row: 2, index: 4};

it('moves to the key at each side', () => {
  expect(keyNameAfter(g, 'left')).toBe('f');
  expect(keyNameAfter(g, 'right')).toBe('h');
  expect(keyNameAfter(g, 'up')).toBe('t');
  expect(keyNameAfter(g, 'down')).toBe('v');
});

it('goes around the ends of a row, but stays between the first and the last one', () => {
  expect(keyNameAfter({row: 1, index: 0}, 'left')).toBe('ó');
  expect(keyNameAfter({row: 1, index: 11}, 'right')).toBe('q');
  expect(keyNameAfter({row: 0, index: 2}, 'up')).toBe('3');
  expect(keyNameAfter({row: 4, index: 2}, 'down')).toBe('insertSpace');
});

it('reaches the wide keys from any key above them', () => {
  expect(keyNameAfter({row: 3, index: 3}, 'down')).toBe('insertSpace');
  expect(keyNameAfter({row: 3, index: 6}, 'down')).toBe('insertSpace');
  expect(keyNameAfter({row: 3, index: 11}, 'down')).toBe('finish');
});

it.each<[KeyPage, boolean]>([
  ['letters', false],
  ['letters', true],
  ['symbols', false],
  ['symbols', true],
])('fills every row of the page of %s, with several lines: %s', (page, isMultiline) => {
  const columnCounts = keyRows(page, isMultiline).map(row =>
    row.reduce((total, key) => total + key.columnCount, 0),
  );
  expect(columnCounts).toEqual([12, 12, 12, 12, 12]);
});
