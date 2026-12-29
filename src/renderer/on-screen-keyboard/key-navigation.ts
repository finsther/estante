import type {Direction} from '../gamepad/spatial-navigation';
import type {Key, KeyPosition} from './key-layout';

type KeyRows = readonly (readonly Key[])[];

function centerOf(row: readonly Key[], index: number): number {
  const columnsBefore = row.slice(0, index).reduce((total, key) => total + key.columnCount, 0);
  return columnsBefore + (row[index]?.columnCount ?? 0) / 2;
}

function indexAtColumn(row: readonly Key[], column: number): number {
  let lastColumn = 0;
  return row.findIndex(({columnCount}) => {
    lastColumn += columnCount;
    return column < lastColumn;
  });
}

// Rows go around their ends, so the last key is one step away from the first.
export function nextKeyPosition(
  rows: KeyRows,
  {row, index}: KeyPosition,
  direction: Direction,
): KeyPosition {
  const keys = rows[row] ?? [];
  switch (direction) {
    case 'left':
      return {row, index: (index - 1 + keys.length) % keys.length};
    case 'right':
      return {row, index: (index + 1) % keys.length};
    case 'up':
    case 'down': {
      const nextRow = row + (direction === 'up' ? -1 : 1);
      const nextKeys = rows[nextRow];
      return nextKeys === undefined
        ? {row, index}
        : {row: nextRow, index: indexAtColumn(nextKeys, centerOf(keys, index))};
    }
  }
}
