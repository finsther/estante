import {isDriveRoot, isInsideFolder} from '../domain/windows-path';
import type {LibraryFolderRepository} from '../ports/library-folder-repository';

export interface SharedFoldersDependencies {
  readonly libraryFolders: Pick<LibraryFolderRepository, 'list'>;
  // Folders such as Downloads, where programs of every kind end up.
  readonly systemFolderPaths: readonly string[];
}

export type IsSharedFolder = (folderPath: string) => boolean;

// A folder shared with other programs cannot name a game, nor tell which programs belong to it.
export function createIsSharedFolder({
  libraryFolders,
  systemFolderPaths,
}: SharedFoldersDependencies): IsSharedFolder {
  return folderPath => {
    if (isDriveRoot(folderPath)) {
      return true;
    }
    // A library folder with a single game may be that game's own folder.
    const foldersOfSeveralGames = libraryFolders
      .list()
      .filter(({gameCount}) => gameCount > 1)
      .map(({path}) => path);
    return [...systemFolderPaths, ...foldersOfSeveralGames].some(sharedFolderPath =>
      isInsideFolder(sharedFolderPath, folderPath),
    );
  };
}
