import {describe, expect, it} from 'vitest';
import type {GameSummary} from '../../../shared/model/game';
import {featuredGame, recentGames} from './recent-games';
import {uneditedInformation} from '../../testing/unedited-information';
import {notPlayedYet} from '../../testing/not-played-yet';

function gameAddedOnDay(day: number): GameSummary {
  return {
    id: day,
    ...uneditedInformation({name: `Game ${String(day)}`}),
    store: 'local',
    executablePath: `D:\\Games\\${String(day)}\\game.exe`,
    launchArguments: '',
    gameFolderPath: `D:\\Games\\${String(day)}`,
    addedAt: new Date(2026, 11, day),
    bannerUrl: null,
    coverUrl: null,
    isBannerChosen: false,
    hasProviderBanner: false,
    isCoverChosen: false,
    hasProviderCover: false,
    isFavorite: false,
    playtime: notPlayedYet,
    achievementProgress: null,
    metadata: null,
  };
}

const twelveGames = Array.from({length: 12}).map((value, index) => gameAddedOnDay(index + 1));

describe('recentGames', () => {
  it('keeps the ten most recently added games, newest first', () => {
    expect(recentGames(twelveGames, undefined).map(game => game.id)).toEqual([
      12, 11, 10, 9, 8, 7, 6, 5, 4, 3,
    ]);
  });

  it('counts the last time a game was played as recent too', () => {
    const [firstGame, ...otherGames] = twelveGames as [GameSummary, ...GameSummary[]];
    const playedYesterday: GameSummary = {
      ...firstGame,
      playtime: {
        totalMilliseconds: 60_000,
        sessionCount: 1,
        lastPlayedAt: new Date(2026, 11, 20),
        lastSessionMilliseconds: 60_000,
      },
    };

    expect(recentGames([playedYesterday, ...otherGames], undefined)[0]?.id).toBe(1);
  });

  it('brings the featured game to the front when it is not among them', () => {
    expect(recentGames(twelveGames, 1).map(game => game.id)).toEqual([
      1, 12, 11, 10, 9, 8, 7, 6, 5, 4,
    ]);
  });

  it('leaves the order alone when the featured game is already recent', () => {
    expect(recentGames(twelveGames, 10).map(game => game.id)).toEqual([
      12, 11, 10, 9, 8, 7, 6, 5, 4, 3,
    ]);
  });
});

describe('featuredGame', () => {
  it('features the chosen game', () => {
    const recent = recentGames(twelveGames, 5);

    expect(featuredGame(recent, 5)?.id).toBe(5);
  });

  it('features the first recent game when none was chosen or it left the library', () => {
    const recent = recentGames(twelveGames, 404);

    expect(featuredGame(recent, undefined)?.id).toBe(12);
    expect(featuredGame(recent, 404)?.id).toBe(12);
  });
});
