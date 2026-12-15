import {failure, success, type Result} from '../../shared/result';
import type {LibraryEvents} from '../ports/library-events';
import type {LibraryFolderRepository} from '../ports/library-folder-repository';

export interface RemoveLibraryFolderDependencies {
  readonly libraryFolders: LibraryFolderRepository;
  readonly events: LibraryEvents;
}

export function removeLibraryFolder(
  {libraryFolders, events}: RemoveLibraryFolderDependencies,
  libraryFolderId: number,
): Result<undefined, 'unknownLibraryFolder'> {
  if (!libraryFolders.removeWithItsGames(libraryFolderId)) {
    return failure('unknownLibraryFolder');
  }
  events.libraryChanged();
  return success(undefined);
}
