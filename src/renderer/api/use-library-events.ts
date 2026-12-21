import {useQueryClient} from '@tanstack/react-query';
import {useEffect, useState} from 'react';
import type {LibraryScanProgress} from '../../shared/model/library-folder';
import {queryKeys} from './query-keys';

export function useLibraryChanges(): void {
  const queryClient = useQueryClient();
  useEffect(
    () =>
      window.estante.onLibraryChanged(() => {
        void queryClient.invalidateQueries({queryKey: queryKeys.libraryFolders});
        void queryClient.invalidateQueries({queryKey: queryKeys.games});
      }),
    [queryClient],
  );
}

// A game that stops running has a new session to show.
export function useRunningGamesChanges(): void {
  const queryClient = useQueryClient();
  useEffect(
    () =>
      window.estante.onRunningGamesChanged(runningGameIds => {
        queryClient.setQueryData(queryKeys.runningGames, runningGameIds);
        void queryClient.invalidateQueries({queryKey: queryKeys.games});
      }),
    [queryClient],
  );
}

export function useScanProgress(): ReadonlyMap<number, LibraryScanProgress> {
  const [progressByFolder, setProgressByFolder] = useState<
    ReadonlyMap<number, LibraryScanProgress>
  >(new Map());
  useEffect(
    () =>
      window.estante.onScanProgressed(progress => {
        setProgressByFolder(previous => {
          const next = new Map(previous);
          if (progress.scannedFolderCount === progress.totalFolderCount) {
            next.delete(progress.libraryFolderId);
          } else {
            next.set(progress.libraryFolderId, progress);
          }
          return next;
        });
      }),
    [],
  );
  return progressByFolder;
}
