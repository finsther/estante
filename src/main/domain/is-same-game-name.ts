// Steam keeps these in its names; spelled out, "™" would become the letters "TM".
const TRADEMARK_SIGNS = /[®™©℠]/gu;
const COMBINING_MARKS = /\p{Mark}/gu;
const APOSTROPHES = /['’]/gu;
const SEPARATORS = /[^\p{Letter}\p{Number}]+/gu;
const DIGITS = /^\d+$/u;
const LETTERS = /^\p{Letter}+$/u;
const NUMBER_TOKENS = /(?<=^|\s)(\d+|[ivx]+)(?=\s|$)/gu;
const MINIMUM_ACRONYM_LENGTH = 2;
const IGNORED_WORDS = new Set(['the']);
const EDITION_SUFFIXES = [
  'game of the year edition',
  'definitive edition',
  'anniversary edition',
  'complete edition',
  'enhanced edition',
  'ultimate edition',
  'special edition',
  'deluxe edition',
  'gold edition',
  'goty edition',
  'directors cut',
  'remastered',
  'goty',
];
const ROMAN_NUMERALS = [
  'i',
  'ii',
  'iii',
  'iv',
  'v',
  'vi',
  'vii',
  'viii',
  'ix',
  'x',
  'xi',
  'xii',
  'xiii',
  'xiv',
  'xv',
  'xvi',
  'xvii',
  'xviii',
  'xix',
  'xx',
];

// Folder names drop the punctuation and symbols that store titles keep ("Tom Clancys Rainbow Six
// Siege" against "Tom Clancy's Rainbow Six® Siege"), so only letters and digits are compared.
export function normalizeGameName(name: string): string {
  return name
    .replaceAll(TRADEMARK_SIGNS, ' ')
    .normalize('NFKD')
    .replaceAll(COMBINING_MARKS, '')
    .toLowerCase()
    .replaceAll(APOSTROPHES, '')
    .replaceAll(SEPARATORS, ' ')
    .trim();
}

function wordsOf(name: string): string[] {
  return normalizeGameName(name)
    .split(' ')
    .filter(word => word !== '' && !IGNORED_WORDS.has(word));
}

function numberValue(word: string): number | undefined {
  if (DIGITS.test(word)) {
    return Number(word);
  }
  const romanIndex = ROMAN_NUMERALS.indexOf(word);
  return romanIndex === -1 ? undefined : romanIndex + 1;
}

function isSameWord(first: string, second: string): boolean {
  if (first === second) {
    return true;
  }
  const firstNumber = numberValue(first);
  return firstNumber !== undefined && firstNumber === numberValue(second);
}

function isAcronymOf(acronym: string, words: readonly string[]): boolean {
  return (
    acronym.length >= MINIMUM_ACRONYM_LENGTH &&
    LETTERS.test(acronym) &&
    words.length === acronym.length &&
    words.every((word, index) => word.startsWith(acronym.charAt(index)))
  );
}

// Every word of one name has to stand for the same words of the other, in order and with none
// left over, so "Hollow Knight" never matches "Hollow Knight: Silksong".
function wordsMatch(
  shortWords: readonly string[],
  longWords: readonly string[],
  shortIndex = 0,
  longIndex = 0,
): boolean {
  if (shortIndex === shortWords.length) {
    return longIndex === longWords.length;
  }
  const word = shortWords[shortIndex];
  const longWord = longWords[longIndex];
  if (word === undefined || longWord === undefined) {
    return false;
  }
  if (
    isSameWord(word, longWord) &&
    wordsMatch(shortWords, longWords, shortIndex + 1, longIndex + 1)
  ) {
    return true;
  }
  const acronymEnd = longIndex + word.length;
  return (
    isAcronymOf(word, longWords.slice(longIndex, acronymEnd)) &&
    wordsMatch(shortWords, longWords, shortIndex + 1, acronymEnd)
  );
}

// Folders often shorten a title: "GTA 3" for "Grand Theft Auto III".
export function isSameGameName(folderName: string, providerName: string): boolean {
  const folderWords = wordsOf(folderName);
  const providerWords = wordsOf(providerName);
  return (
    folderWords.length > 0 &&
    (wordsMatch(folderWords, providerWords) || wordsMatch(providerWords, folderWords))
  );
}

function alternativeNumberSpelling(name: string): string | undefined {
  const normalizedName = normalizeGameName(name);
  const respelledName = normalizedName.replaceAll(NUMBER_TOKENS, word => {
    const value = numberValue(word);
    if (value === undefined) {
      return word;
    }
    return DIGITS.test(word) ? (ROMAN_NUMERALS[value - 1] ?? word) : String(value);
  });
  return respelledName === normalizedName ? undefined : respelledName;
}

function withoutTrademarkSigns(name: string): string {
  return name.replaceAll(TRADEMARK_SIGNS, '').replaceAll(/\s+/gu, ' ').trim();
}

export interface EditionName {
  readonly baseName: string;
  readonly edition: string;
}

export function splitEdition(name: string): EditionName | undefined {
  const normalizedName = normalizeGameName(name);
  const edition = EDITION_SUFFIXES.find(suffix => normalizedName.endsWith(` ${suffix}`));
  if (edition === undefined) {
    return undefined;
  }
  const baseName = normalizedName.slice(0, -edition.length).trim().replace(/ the$/u, '');
  return baseName === '' ? undefined : {baseName, edition};
}

// Store search engines treat "3" and "III" as different words and rank an edition name ("Definitive
// Edition") above the game's own, so a folder name is searched for in these spellings, in order.
export function searchQueriesFor(name: string): string[] {
  const baseName = splitEdition(name)?.baseName;
  const queries = [
    withoutTrademarkSigns(name),
    alternativeNumberSpelling(name),
    baseName,
    baseName === undefined ? undefined : alternativeNumberSpelling(baseName),
  ].filter((query): query is string => query !== undefined && query !== '');
  return [...new Set(queries)];
}
