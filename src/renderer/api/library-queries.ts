import {queryOptions} from '@tanstack/react-query';
import {queryKeys} from './query-keys';

export const libraryFoldersQuery = queryOptions({
  queryKey: queryKeys.libraryFolders,
  queryFn: () => window.estante.listLibraryFolders(),
});

export const runningGamesQuery = queryOptions({
  queryKey: queryKeys.runningGames,
  queryFn: () => window.estante.listRunningGames(),
});

export const gamesQuery = queryOptions({
  queryKey: queryKeys.games,
  queryFn: () => window.estante.listGames(),
});

export const playHistoryQuery = queryOptions({
  queryKey: queryKeys.playHistory,
  queryFn: () => window.estante.getPlayHistory(),
});

export const gameCollectionsQuery = queryOptions({
  queryKey: queryKeys.gameCollections,
  queryFn: () => window.estante.listGameCollections(),
});

export function gameAchievementsQuery(gameId: number) {
  return queryOptions({
    queryKey: queryKeys.gameAchievements(gameId),
    queryFn: () => window.estante.listAchievements({gameId}),
  });
}
