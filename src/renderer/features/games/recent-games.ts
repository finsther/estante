import type {GameSummary} from '../../../shared/model/game';

const recentGameLimit = 10;

export function byMostRecentlyAdded(first: GameSummary, second: GameSummary): number {
  return second.addedAt.getTime() - first.addedAt.getTime();
}

// Until play sessions are recorded, the most recently added games are the recent ones.
export function recentGames(
  games: readonly GameSummary[],
  featuredGameId: number | undefined,
): GameSummary[] {
  const recent = games.toSorted(byMostRecentlyAdded).slice(0, recentGameLimit);
  const featuredGame = games.find(game => game.id === featuredGameId);
  if (featuredGame === undefined || recent.includes(featuredGame)) {
    return recent;
  }
  return [featuredGame, ...recent.slice(0, recentGameLimit - 1)];
}

export function featuredGame(
  recent: readonly GameSummary[],
  featuredGameId: number | undefined,
): GameSummary | undefined {
  return recent.find(game => game.id === featuredGameId) ?? recent[0];
}
