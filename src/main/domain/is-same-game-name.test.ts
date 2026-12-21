import {describe, expect, it} from 'vitest';
import {isSameGameName} from './is-same-game-name';

describe('isSameGameName', () => {
  it.each([
    ['The Witcher 3 Wild Hunt', 'The Witcher 3: Wild Hunt'],
    ['hollow knight', 'Hollow Knight'],
    ['Pokemon Legends Arceus', 'Pokémon Legends: Arceus'],
    ['Tom Clancys Rainbow Six Siege', "Tom Clancy's Rainbow Six® Siege"],
    ['Half-Life_2', 'Half-Life 2'],
  ])('matches the folder "%s" with "%s"', (folderName, providerName) => {
    expect(isSameGameName(folderName, providerName)).toBe(true);
  });

  it.each([
    ['NTEGlobal', 'Neverness to Everness'],
    ['Hollow Knight', 'Hollow Knight: Silksong'],
    ['Portal', 'Portal 2'],
    ['!!!', '???'],
  ])('does not match the folder "%s" with "%s"', (folderName, providerName) => {
    expect(isSameGameName(folderName, providerName)).toBe(false);
  });
});
