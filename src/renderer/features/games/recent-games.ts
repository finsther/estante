import type {GameSummary} from '../../../shared/model/game';

const recentGameLimit = 10;

export function byMostRecentlyAdded(first: GameSummary, second: GameSummary): number {
  return second.addedAt.getTime() - first.addedAt.getTime();
}

function lastActivity({addedAt, playtime}: GameSummary): number {
  return Math.max(addedAt.getTime(), playtime.lastPlayedAt?.getTime() ?? 0);
}

// A game just added counts as recent too, so it does not hide behind games played weeks ago.
export function byMostRecentActivity(first: GameSummary, second: GameSummary): number {
  return lastActivity(second) - lastActivity(first);
}

export function recentGames(
  games: readonly GameSummary[],
  featuredGameId: number | undefined,
): GameSummary[] {
  const recent = games.toSorted(byMostRecentActivity).slice(0, recentGameLimit);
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
