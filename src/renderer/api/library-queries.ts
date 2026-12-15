import {queryOptions} from '@tanstack/react-query';
import {queryKeys} from './query-keys';

export const libraryFoldersQuery = queryOptions({
  queryKey: queryKeys.libraryFolders,
  queryFn: () => window.estante.listLibraryFolders(),
});

export const gamesQuery = queryOptions({
  queryKey: queryKeys.games,
  queryFn: () => window.estante.listGames(),
});
