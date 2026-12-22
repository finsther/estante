import {describe, expect, it} from 'vitest';
import type {GameMetadata, GameSummary} from '../../../shared/model/game';
import {closestGameName, gameDetailTexts, searchGames} from './game-search';
import {notPlayedYet} from '../../testing/not-played-yet';

function game(
  id: number,
  name: string,
  metadata: Partial<GameMetadata> | null = null,
): GameSummary {
  return {
    id,
    name,
    store: 'local',
    executablePath: `D:\\Juegos\\${name}\\game.exe`,
    gameFolderPath: `D:\\Juegos\\${name}`,
    addedAt: new Date(2026, 11, id),
    bannerUrl: null,
    coverUrl: null,
    isBannerChosen: false,
    hasProviderBanner: false,
    playtime: notPlayedYet,
    achievementProgress: null,
    metadata:
      metadata === null
        ? null
        : {
            provider: 'rawg',
            providerGameId: String(id),
            name,
            genres: [],
            developers: [],
            releaseYear: null,
            description: null,
            rating: null,
            ...metadata,
          },
  };
}

function names(games: GameSummary[]): string[] {
  return games.map(foundGame => foundGame.name);
}

describe('searchGames', () => {
  it('shows the five newest games before anything is typed', () => {
    const games = [1, 2, 3, 4, 5, 6].map(id => game(id, `Juego ${String(id)}`));

    expect(names(searchGames(games, '  '))).toEqual([
      'Juego 6',
      'Juego 5',
      'Juego 4',
      'Juego 3',
      'Juego 2',
    ]);
  });

  it('ranks the start of a name, then the start of a word, then anything inside it', () => {
    const games = [
      game(1, 'Hollow Knight'),
      game(2, 'Shadow of the Colossus'),
      game(3, 'Knights of the Old Republic'),
    ];

    expect(names(searchGames(games, 'kni'))).toEqual([
      'Knights of the Old Republic',
      'Hollow Knight',
    ]);
    expect(names(searchGames(games, 'ow'))).toEqual(['Shadow of the Colossus', 'Hollow Knight']);
  });

  it('ignores accents and case', () => {
    expect(names(searchGames([game(1, 'Ámbar y Sal')], 'AMBAR'))).toEqual(['Ámbar y Sal']);
  });

  it('finds games by genre in Spanish, studio and year after the ones found by name', () => {
    const games = [
      game(1, 'Hades', {
        genres: ['Action', 'RPG'],
        developers: ['Supergiant Games'],
        releaseYear: 2020,
      }),
      game(2, 'Accion Total'),
      game(3, 'Celeste', {
        genres: ['Platformer'],
        developers: ['Maddy Makes Games'],
        releaseYear: 2018,
      }),
    ];

    expect(names(searchGames(games, 'acción'))).toEqual(['Accion Total', 'Hades']);
    expect(names(searchGames(games, 'supergiant'))).toEqual(['Hades']);
    expect(names(searchGames(games, '2018'))).toEqual(['Celeste']);
  });

  it('keeps the newest first among games that match equally well', () => {
    const games = [game(1, 'Trinchera 9'), game(2, 'Trinchera 10')];

    expect(names(searchGames(games, 'trinchera'))).toEqual(['Trinchera 10', 'Trinchera 9']);
  });
});

describe('gameDetailTexts', () => {
  it('shows genres in Spanish, studios and year', () => {
    expect(
      gameDetailTexts(
        game(1, 'Hades', {
          genres: ['Action', 'RPG'],
          developers: ['Supergiant Games'],
          releaseYear: 2020,
        }),
      ),
    ).toEqual(['Acción y Rol', 'Supergiant Games', '2020']);
  });

  it('has nothing to show without metadata', () => {
    expect(gameDetailTexts(game(1, 'NTEGlobal'))).toEqual([]);
  });
});

describe('closestGameName', () => {
  const games = [game(1, 'Hades'), game(2, 'Hollow Knight')];

  it('offers the name closest to a mistyped search', () => {
    expect(closestGameName(games, 'hadse')).toBe('Hades');
    expect(closestGameName(games, 'knigth')).toBe('Hollow Knight');
  });

  it('offers nothing when no name is close', () => {
    expect(closestGameName(games, 'zzzz')).toBeUndefined();
  });
});
