import {useMutation, useQuery} from '@tanstack/react-query';
import {TooltipTrigger} from 'react-aria-components';
import type {LibraryFolder, LibraryScanProgress} from '../../../shared/model/library-folder';
import {libraryFoldersQuery} from '../../api/library-queries';
import {useScanProgress} from '../../api/use-library-events';
import {Button} from '../../components/button';
import {Icon} from '../../components/icon';
import {IconButton} from '../../components/icon-button';
import {PlainTooltip} from '../../components/plain-tooltip';
import {useSnackbarStore} from '../../components/snackbar-store';
import {messages} from '../../messages';
import {
  useAddLibraryFolder,
  useIsLastAddedFolderAlreadyInLibrary,
} from '../library-folders/use-add-library-folder';
import {useRemoveLibraryFolder} from '../library-folders/use-remove-library-folder';
import styles from './settings-screen.module.css';

const folderMessages = messages.settings.libraryFolders;

function folderStatus(folder: LibraryFolder, progress: LibraryScanProgress | undefined): string {
  if (progress !== undefined) {
    return folderMessages.scanning(progress.scannedFolderCount, progress.totalFolderCount);
  }
  if (!folder.isFound) {
    return folderMessages.folderNotFound;
  }
  if (folder.lastScannedAt === null) {
    return folderMessages.neverScanned;
  }
  if (folder.gameCount === 0) {
    return folderMessages.noGamesFound;
  }
  return folderMessages.lastScan(folder.lastScannedAt);
}

export function LibraryFoldersCard() {
  const scanProgress = useScanProgress();
  const libraryFolders = useQuery(libraryFoldersQuery);
  const addFolder = useAddLibraryFolder();
  const isLastAddedFolderAlreadyInLibrary = useIsLastAddedFolderAlreadyInLibrary();
  const folderRemoval = useRemoveLibraryFolder();
  const visibleFolders = libraryFolders.data?.filter(
    folder => !folderRemoval.isRemoving(folder.id),
  );
  const showMessage = useSnackbarStore(state => state.showMessage);
  const scanFolder = useMutation({
    mutationFn: (libraryFolderId: number) => window.estante.scanLibraryFolder({libraryFolderId}),
    onError: () => {
      showMessage(folderMessages.scanFailed);
    },
  });

  return (
    <section className={styles.card} aria-labelledby="library-folders-heading">
      <h2 id="library-folders-heading" className={styles.cardHeading}>
        {folderMessages.heading}
      </h2>
      {visibleFolders?.length === 0 && (
        <p className={styles.cardMessage}>{folderMessages.noFolders}</p>
      )}
      <ul className={styles.rows}>
        {visibleFolders?.map(folder => (
          <li key={folder.id} className={styles.row} data-missing={!folder.isFound || undefined}>
            <Icon name={folder.isFound ? 'folder' : 'folder_off'} className={styles.rowIcon} />
            <div className={styles.rowText}>
              <span className={styles.folderPath}>{folder.path}</span>
              <span className={styles.rowSupportingText}>
                {folderStatus(folder, scanProgress.get(folder.id))}
              </span>
            </div>
            <Button
              variant="outlined"
              iconName="refresh"
              isDisabled={scanProgress.has(folder.id)}
              onPress={() => {
                scanFolder.mutate(folder.id);
              }}
            >
              {folderMessages.scanAgain}
            </Button>
            <TooltipTrigger delay={500}>
              <IconButton
                variant="standard"
                iconName="link_off"
                isDestructive
                aria-label={folderMessages.removeFolder(folder.path)}
                isDisabled={scanProgress.has(folder.id)}
                onPress={() => {
                  folderRemoval.removeFolder(folder.id);
                }}
              />
              <PlainTooltip>{folderMessages.remove}</PlainTooltip>
            </TooltipTrigger>
          </li>
        ))}
      </ul>
      {isLastAddedFolderAlreadyInLibrary && (
        <p className={styles.cardMessage} role="status">
          {folderMessages.folderAlreadyAdded}
        </p>
      )}
      <div className={styles.cardFooter}>
        <Button
          variant="tonal"
          iconName="create_new_folder"
          onPress={() => {
            addFolder.mutate();
          }}
        >
          {folderMessages.addFolder}
        </Button>
      </div>
    </section>
  );
}
