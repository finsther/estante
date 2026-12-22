import {describe, expect, it} from 'vitest';
import type {GameSummary} from '../../../shared/model/game';
import {
  filterAndSortGames,
  genresInLibrary,
  hasActiveFilters,
  releaseYearsInLibrary,
} from './library-games';
import {notPlayedYet} from '../../testing/not-played-yet';

function game(
  id: number,
  name: string,
  addedOnDay: number,
  genres?: string[],
  releaseYear: number | null = null,
): GameSummary {
  return {
    id,
    name,
    store: 'local',
    executablePath: `D:\\Juegos\\${name}\\game.exe`,
    gameFolderPath: `D:\\Juegos\\${name}`,
    addedAt: new Date(2026, 11, addedOnDay),
    bannerUrl: null,
    coverUrl: null,
    isBannerChosen: false,
    hasProviderBanner: false,
    playtime: notPlayedYet,
    metadata:
      genres === undefined
        ? null
        : {
            provider: 'rawg',
            providerGameId: String(id),
            name,
            genres,
            developers: [],
            releaseYear,
            description: null,
            rating: null,
          },
  };
}

const games = [
  game(1, 'Ámbar y Sal', 3, ['Adventure', 'Indie'], 2021),
  game(2, 'Trinchera 10', 1, ['Shooter', 'Action'], 2024),
  game(3, 'Trinchera 9', 2, ['Shooter'], 2021),
  game(4, 'celeste', 4),
];

const noFilters = {searchText: '', store: undefined, genre: undefined, releaseYear: undefined};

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

  it('sorts the most recently played and the most played first, then the rest by name', () => {
    const hour = 3_600_000;
    function played(playedGame: GameSummary, lastPlayedOnDay: number, hours: number): GameSummary {
      return {
        ...playedGame,
        playtime: {
          totalMilliseconds: hours * hour,
          sessionCount: 1,
          lastPlayedAt: new Date(2026, 11, lastPlayedOnDay),
          lastSessionMilliseconds: hours * hour,
        },
      };
    }
    const [amber, trenchTen, trenchNine, celeste] = games as [
      GameSummary,
      GameSummary,
      GameSummary,
      GameSummary,
    ];
    const playedGames = [amber, played(trenchTen, 20, 2), played(trenchNine, 18, 30), celeste];

    expect(names(filterAndSortGames(playedGames, noFilters, 'recentlyPlayed'))).toEqual([
      'Trinchera 10',
      'Trinchera 9',
      'Ámbar y Sal',
      'celeste',
    ]);
    expect(names(filterAndSortGames(playedGames, noFilters, 'mostPlayed'))).toEqual([
      'Trinchera 9',
      'Trinchera 10',
      'Ámbar y Sal',
      'celeste',
    ]);
  });

  it('finds games without caring about accents or case', () => {
    expect(
      names(
        filterAndSortGames(
          games,
          {searchText: '  AMBAR ', store: undefined, genre: undefined, releaseYear: undefined},
          'name',
        ),
      ),
    ).toEqual(['Ámbar y Sal']);
  });

  it('keeps only the games of the chosen genre', () => {
    expect(
      names(
        filterAndSortGames(
          games,
          {searchText: '', store: undefined, genre: 'Shooter', releaseYear: undefined},
          'name',
        ),
      ),
    ).toEqual(['Trinchera 9', 'Trinchera 10']);
  });

  it('keeps only the games released in the chosen year', () => {
    expect(
      names(
        filterAndSortGames(
          games,
          {searchText: '', store: undefined, genre: undefined, releaseYear: 2021},
          'name',
        ),
      ),
    ).toEqual(['Ámbar y Sal', 'Trinchera 9']);
  });

  it('keeps only the games of the chosen store', () => {
    expect(
      filterAndSortGames(
        games,
        {searchText: '', store: 'local', genre: undefined, releaseYear: undefined},
        'name',
      ),
    ).toHaveLength(4);
  });
});

describe('hasActiveFilters', () => {
  it('ignores a search made only of spaces', () => {
    expect(
      hasActiveFilters({
        searchText: '   ',
        store: undefined,
        genre: undefined,
        releaseYear: undefined,
      }),
    ).toBe(false);
    expect(
      hasActiveFilters({
        searchText: 'cel',
        store: undefined,
        genre: undefined,
        releaseYear: undefined,
      }),
    ).toBe(true);
    expect(
      hasActiveFilters({searchText: '', store: 'local', genre: undefined, releaseYear: undefined}),
    ).toBe(true);
    expect(
      hasActiveFilters({searchText: '', store: undefined, genre: 'RPG', releaseYear: undefined}),
    ).toBe(true);
    expect(
      hasActiveFilters({searchText: '', store: undefined, genre: undefined, releaseYear: 2020}),
    ).toBe(true);
  });
});

describe('genresInLibrary', () => {
  it('lists each genre once, in the order of its Spanish name', () => {
    expect(genresInLibrary(games)).toEqual(['Action', 'Adventure', 'Shooter', 'Indie']);
  });
});

describe('releaseYearsInLibrary', () => {
  it('lists each release year once, the newest first', () => {
    expect(releaseYearsInLibrary(games)).toEqual([2024, 2021]);
  });
});
