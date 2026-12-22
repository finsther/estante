import {describe, expect, it} from 'vitest';
import {isSameGameName, searchQueriesFor} from './is-same-game-name';

describe('isSameGameName', () => {
  it.each([
    ['The Witcher 3 Wild Hunt', 'The Witcher 3: Wild Hunt'],
    ['hollow knight', 'Hollow Knight'],
    ['Pokemon Legends Arceus', 'Pokémon Legends: Arceus'],
    ['Tom Clancys Rainbow Six Siege', "Tom Clancy's Rainbow Six® Siege"],
    ['Half-Life_2', 'Half-Life 2'],
    [
      'GTA San Andreas Definitive Edition',
      'Grand Theft Auto: San Andreas – The Definitive Edition',
    ],
    ['GTA Vice City Definitive Edition', 'Grand Theft Auto: Vice City – The Definitive Edition'],
    ['GTA 3 Definitive Edition', 'Grand Theft Auto III – The Definitive Edition'],
    ['Final Fantasy VII', 'Final Fantasy 7'],
    ['Witcher 3', 'The Witcher 3'],
    ['GTA 3 Definitive Edition', 'Grand Theft Auto III: The Definitive Edition'],
  ])('matches the folder "%s" with "%s"', (folderName, providerName) => {
    expect(isSameGameName(folderName, providerName)).toBe(true);
  });

  it.each([
    ['NTE Global', 'A.V.A Global'],
    ['Hollow Knight', 'Hollow Knight: Silksong'],
    ['Portal', 'Portal 2'],
    ['GTA San Andreas Definitive Edition', 'Grand Theft Auto: San Andreas'],
    ['GTA Vice City Definitive Edition', 'Grand Theft Auto: Vice City Stories'],
    ['GTA 3 Definitive Edition', 'Mafia III: Definitive Edition'],
    ['!!!', '???'],
  ])('does not match the folder "%s" with "%s"', (folderName, providerName) => {
    expect(isSameGameName(folderName, providerName)).toBe(false);
  });
});

describe('trademark signs in the names of a store', () => {
  it('ignores them when comparing', () => {
    expect(isSameGameName("Tom Clancy's Rainbow Six® Siege", 'Tom Clancys Rainbow Six Siege')).toBe(
      true,
    );
    expect(isSameGameName('NieR:Automata™', 'NieR: Automata')).toBe(true);
  });

  it('searches without them', () => {
    expect(searchQueriesFor('DARK SOULS™ : REMASTERED')[0]).toBe('DARK SOULS : REMASTERED');
    expect(searchQueriesFor('NieR:Automata™')).toEqual(['NieR:Automata']);
  });
});

describe('searchQueriesFor', () => {
  it('searches with roman numerals and without the edition after the folder name', () => {
    expect(searchQueriesFor('GTA 3 Definitive Edition')).toEqual([
      'GTA 3 Definitive Edition',
      'gta iii definitive edition',
      'gta 3',
      'gta iii',
    ]);
  });

  it('turns roman numerals into numbers', () => {
    expect(searchQueriesFor('Final Fantasy VII')).toEqual(['Final Fantasy VII', 'final fantasy 7']);
  });

  it('searches only the folder name when it has no number nor edition', () => {
    expect(searchQueriesFor('Hollow Knight')).toEqual(['Hollow Knight']);
  });
});
