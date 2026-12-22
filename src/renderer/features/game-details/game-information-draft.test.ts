import {describe, expect, it} from 'vitest';
import type {GameInformation} from '../../../shared/model/game-information';
import {draftOf, hasValidReleaseYear, informationFrom} from './game-information-draft';

const original: GameInformation = {
  name: 'Bully',
  genres: ['Action'],
  developers: ['Rockstar Games, Inc.', 'Mad Doc Software'],
  releaseYear: null,
  description: 'Un año escolar.\n',
};

describe('informationFrom', () => {
  it('gives back the original when nothing was written', () => {
    expect(informationFrom(draftOf(original), original)).toEqual(original);
  });

  it('separates the studios by commas and leaves out the empty ones', () => {
    const draft = {...draftOf(original), developers: ' Rockstar Vancouver ,, Mad Doc '};

    expect(informationFrom(draft, original).developers).toEqual(['Rockstar Vancouver', 'Mad Doc']);
  });
});

describe('hasValidReleaseYear', () => {
  it.each([
    ['', true],
    [' 2008 ', true],
    ['208', false],
    ['20081', false],
    ['abcd', false],
  ])('checks "%s"', (releaseYear, isValid) => {
    expect(hasValidReleaseYear({...draftOf(original), releaseYear})).toBe(isValid);
  });
});
