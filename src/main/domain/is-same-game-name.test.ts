import {describe, expect, it} from 'vitest';
import {alternativeNumberSpelling, isSameGameName} from './is-same-game-name';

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

describe('alternativeNumberSpelling', () => {
  it('spells numbers as roman numerals and roman numerals as numbers', () => {
    expect(alternativeNumberSpelling('GTA 3 Definitive Edition')).toBe(
      'gta iii definitive edition',
    );
    expect(alternativeNumberSpelling('Final Fantasy VII')).toBe('final fantasy 7');
  });

  it('has no other spelling for a name without numbers', () => {
    expect(alternativeNumberSpelling('Hollow Knight')).toBeUndefined();
  });
});
