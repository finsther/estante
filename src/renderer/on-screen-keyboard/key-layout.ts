import {messages} from '../messages';

export type KeyPage = 'letters' | 'symbols';

export type KeyAction =
  | 'changePage'
  | 'changeCapitals'
  | 'moveCaretBack'
  | 'moveCaretForward'
  | 'insertSpace'
  | 'insertLineBreak'
  | 'erase'
  | 'finish';

export type Key = ({readonly character: string} | {readonly action: KeyAction}) & {
  readonly columnCount: number;
};

export interface KeyPosition {
  readonly row: number;
  readonly index: number;
}

const symbolRows = ['1234567890-_', '!?¡¿.,;:\'"`´', String.raw`()[]{}<>/\|~`, '@#$%&*+=^°€™'];

function characterKeys(characters: string): Key[] {
  return Array.from(characters, character => ({character, columnCount: 1}));
}

function letterRows(): Key[][] {
  const [numbers, ...letters] = messages.onScreenKeyboard.letterRows.map(row => characterKeys(row));
  const lastLetters = letters.pop() ?? [];
  return [numbers ?? [], ...letters, [{action: 'changeCapitals', columnCount: 1}, ...lastLetters]];
}

function editingRow(isMultiline: boolean): Key[] {
  return [
    {action: 'changePage', columnCount: 2},
    {action: 'moveCaretBack', columnCount: 1},
    {action: 'insertSpace', columnCount: isMultiline ? 3 : 4},
    {action: 'moveCaretForward', columnCount: 1},
    ...(isMultiline ? [{action: 'insertLineBreak', columnCount: 1} as const] : []),
    {action: 'erase', columnCount: 2},
    {action: 'finish', columnCount: 2},
  ];
}

export function keyRows(page: KeyPage, isMultiline: boolean): readonly (readonly Key[])[] {
  const characterRows =
    page === 'letters' ? letterRows() : symbolRows.map(row => characterKeys(row));
  return [...characterRows, editingRow(isMultiline)];
}
