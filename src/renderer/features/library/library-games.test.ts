import {describe, expect, it} from 'vitest';
import type {GameSummary} from '../../../shared/model/game';
import {filterAndSortGames, genresInLibrary, hasActiveFilters} from './library-games';

function game(id: number, name: string, addedOnDay: number, genres?: string[]): GameSummary {
  return {
    id,
    name,
    store: 'local',
    executablePath: `D:\\Juegos\\${name}\\game.exe`,
    gameFolderPath: `D:\\Juegos\\${name}`,
    addedAt: new Date(2026, 11, addedOnDay),
    bannerUrl: null,
    metadata:
      genres === undefined
        ? null
        : {
            provider: 'rawg',
            providerGameId: String(id),
            name,
            genres,
            developers: [],
            releaseYear: null,
            description: null,
            rating: null,
          },
  };
}

const games = [
  game(1, 'Ámbar y Sal', 3, ['Adventure', 'Indie']),
  game(2, 'Trinchera 10', 1, ['Shooter', 'Action']),
  game(3, 'Trinchera 9', 2, ['Shooter']),
  game(4, 'celeste', 4),
];

const noFilters = {searchText: '', store: undefined, genre: undefined};

function names(filteredGames: GameSummary[]): string[] {
  return filteredGames.map(filteredGame => filteredGame.name);
}

describe('filterAndSortGames', () => {
  it('sorts by name ignoring case and reading numbers as numbers', () => {
    expect(names(filterAndSortGames(games, noFilters, 'name'))).toEqual([
      'Ámbar y Sal',
      'celeste',
      'Trinchera 9',
      'Trinchera 10',
    ]);
  });

  it('sorts by name backwards and by the most recently added', () => {
    expect(names(filterAndSortGames(games, noFilters, 'nameDescending'))).toEqual([
      'Trinchera 10',
      'Trinchera 9',
      'celeste',
      'Ámbar y Sal',
    ]);
    expect(names(filterAndSortGames(games, noFilters, 'recentlyAdded'))).toEqual([
      'celeste',
      'Ámbar y Sal',
      'Trinchera 9',
      'Trinchera 10',
    ]);
  });

  it('finds games without caring about accents or case', () => {
    expect(
      names(
        filterAndSortGames(
          games,
          {searchText: '  AMBAR ', store: undefined, genre: undefined},
          'name',
        ),
      ),
    ).toEqual(['Ámbar y Sal']);
  });

  it('keeps only the games of the chosen genre', () => {
    expect(
      names(
        filterAndSortGames(games, {searchText: '', store: undefined, genre: 'Shooter'}, 'name'),
      ),
    ).toEqual(['Trinchera 9', 'Trinchera 10']);
  });

  it('keeps only the games of the chosen store', () => {
    expect(
      filterAndSortGames(games, {searchText: '', store: 'local', genre: undefined}, 'name'),
    ).toHaveLength(4);
  });
});

describe('hasActiveFilters', () => {
  it('ignores a search made only of spaces', () => {
    expect(hasActiveFilters({searchText: '   ', store: undefined, genre: undefined})).toBe(false);
    expect(hasActiveFilters({searchText: 'cel', store: undefined, genre: undefined})).toBe(true);
    expect(hasActiveFilters({searchText: '', store: 'local', genre: undefined})).toBe(true);
    expect(hasActiveFilters({searchText: '', store: undefined, genre: 'RPG'})).toBe(true);
  });
});

describe('genresInLibrary', () => {
  it('lists each genre once, in the order of its Spanish name', () => {
    expect(genresInLibrary(games)).toEqual(['Action', 'Adventure', 'Shooter', 'Indie']);
  });
});
