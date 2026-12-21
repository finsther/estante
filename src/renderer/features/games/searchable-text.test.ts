import {describe, expect, it} from 'vitest';
import {findMatch, searchableText} from './searchable-text';

describe('searchableText', () => {
  it('drops accents and case', () => {
    expect(searchableText('Pokémon ÁMBAR')).toBe('pokemon ambar');
  });
});

describe('findMatch', () => {
  it('finds the searched text in the original text, accents included', () => {
    expect(findMatch('Pokémon Ámbar', 'kemon a')).toEqual({start: 2, end: 9});
  });

  it('finds the text when its accents are written as separate marks', () => {
    expect(findMatch('Poke\u0301mon', 'kemon')).toEqual({start: 2, end: 8});
  });

  it('finds nothing for an empty search or a missing text', () => {
    expect(findMatch('Hades', '')).toBeUndefined();
    expect(findMatch('Hades', 'zag')).toBeUndefined();
  });
});
