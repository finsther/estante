import {useMutation, useQuery} from '@tanstack/react-query';
import {Button} from 'react-aria-components';
import type {LibraryFolder, LibraryScanProgress} from '../../../shared/model/library-folder';
import {queryKeys} from '../../api/query-keys';
import {useLibraryChanges, useScanProgress} from '../../api/use-library-events';
import {messages} from '../../messages';
import styles from './library-screen.module.css';

function folderStatus(folder: LibraryFolder, progress: LibraryScanProgress | undefined): string {
  if (progress !== undefined) {
    return messages.library.scanning(progress.scannedFolderCount, progress.totalFolderCount);
  }
  if (!folder.isFound) {
    return messages.library.folderNotFound;
  }
  if (folder.lastScannedAt === null) {
    return messages.library.neverScanned;
  }
  return messages.library.lastScan(folder.lastScannedAt);
}

export function LibraryScreen() {
  useLibraryChanges();
  const scanProgress = useScanProgress();
  const libraryFolders = useQuery({
    queryKey: queryKeys.libraryFolders,
    queryFn: () => window.estante.listLibraryFolders(),
  });
  const games = useQuery({queryKey: queryKeys.games, queryFn: () => window.estante.listGames()});
  const addFolder = useMutation({mutationFn: () => window.estante.addLibraryFolder()});
  const scanFolder = useMutation({
    mutationFn: (libraryFolderId: number) => window.estante.scanLibraryFolder({libraryFolderId}),
  });

  const folderAlreadyAdded =
    addFolder.data?.ok === false && addFolder.data.error.code === 'folderAlreadyAdded';

  return (
    <div className={styles.libraryScreen}>
      <section className={styles.section} aria-labelledby="library-folders-heading">
        <header className={styles.sectionHeader}>
          <h2 id="library-folders-heading" className={styles.sectionTitle}>
            {messages.library.foldersHeading}
          </h2>
          <Button
            className={styles.filledButton}
            onPress={() => {
              addFolder.mutate();
            }}
          >
            <span className={`material-symbols-rounded ${styles.icon ?? ''}`} aria-hidden="true">
              create_new_folder
            </span>
            {messages.library.addFolder}
          </Button>
        </header>
        {folderAlreadyAdded && <p role="status">{messages.library.folderAlreadyAdded}</p>}
        {libraryFolders.data?.length === 0 && (
          <p className={styles.emptyState}>{messages.library.noFolders}</p>
        )}
        <ul className={styles.list}>
          {libraryFolders.data?.map(folder => (
            <li key={folder.id} className={styles.folderRow}>
              <div className={styles.rowText}>
                <span className={styles.folderPath}>{folder.path}</span>
                <span className={styles.supportingText}>
                  {folderStatus(folder, scanProgress.get(folder.id))}
                </span>
              </div>
              <Button
                className={styles.outlinedButton}
                isDisabled={scanProgress.has(folder.id)}
                onPress={() => {
                  scanFolder.mutate(folder.id);
                }}
              >
                {messages.library.scanAgain}
              </Button>
            </li>
          ))}
        </ul>
      </section>

      <section className={styles.section} aria-labelledby="library-games-heading">
        <h2 id="library-games-heading" className={styles.sectionTitle}>
          {messages.library.gamesHeading(games.data?.length ?? 0)}
        </h2>
        {games.data?.length === 0 && (
          <p className={styles.emptyState}>{messages.library.noGames}</p>
        )}
        <ul className={styles.list}>
          {games.data?.map(game => (
            <li key={game.id} className={styles.gameRow}>
              <span className={styles.gameName}>{game.name}</span>
              <span className={styles.supportingText}>{game.executablePath}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
