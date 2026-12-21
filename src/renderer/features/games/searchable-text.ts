import {messages} from '../../messages';

export interface TextMatch {
  readonly start: number;
  readonly end: number;
}

// Neither accents nor case decide a match: "pokemon" finds "Pokémon".
export function searchableText(text: string): string {
  return text
    .normalize('NFD')
    .replaceAll(/\p{Diacritic}/gu, '')
    .toLocaleLowerCase(messages.locale);
}

// The match is found in the searchable text but highlighted in the original, and the two can
// differ in length, so every searchable character remembers where it came from.
export function findMatch(text: string, searchedText: string): TextMatch | undefined {
  if (searchedText === '') {
    return undefined;
  }
  let searchable = '';
  const originalStarts: number[] = [];
  const originalEnds: number[] = [];
  let originalOffset = 0;
  for (const character of text) {
    const searchableCharacter = searchableText(character);
    originalStarts.push(...Array<number>(searchableCharacter.length).fill(originalOffset));
    originalEnds.push(
      ...Array<number>(searchableCharacter.length).fill(originalOffset + character.length),
    );
    searchable += searchableCharacter;
    originalOffset += character.length;
  }
  const start = searchable.indexOf(searchedText);
  if (start === -1) {
    return undefined;
  }
  return {
    start: originalStarts[start] ?? 0,
    end: originalEnds[start + searchedText.length - 1] ?? text.length,
  };
}
