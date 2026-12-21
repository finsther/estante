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
