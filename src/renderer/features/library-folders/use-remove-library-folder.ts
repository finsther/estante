import {useState} from 'react';
import {useSnackbarStore} from '../../components/snackbar-store';
import {messages} from '../../messages';

const folderMessages = messages.settings.libraryFolders;

interface LibraryFolderRemoval {
  readonly isRemoving: (libraryFolderId: number) => boolean;
  readonly removeFolder: (libraryFolderId: number) => void;
}

// The folder leaves the list right away, but stays in the library until the undo message is gone.
export function useRemoveLibraryFolder(): LibraryFolderRemoval {
  const [removingFolderIds, setRemovingFolderIds] = useState<ReadonlySet<number>>(new Set());
  const showMessage = useSnackbarStore(state => state.showMessage);

  function keepFolder(libraryFolderId: number): void {
    setRemovingFolderIds(previous => {
      const next = new Set(previous);
      next.delete(libraryFolderId);
      return next;
    });
  }

  return {
    isRemoving: libraryFolderId => removingFolderIds.has(libraryFolderId),
    removeFolder: libraryFolderId => {
      setRemovingFolderIds(previous => new Set(previous).add(libraryFolderId));
      showMessage(folderMessages.folderRemoved, {
        action: {
          label: folderMessages.undo,
          onPress: () => {
            keepFolder(libraryFolderId);
          },
        },
        onDismiss: () => {
          void window.estante.removeLibraryFolder({libraryFolderId});
        },
      });
    },
  };
}
