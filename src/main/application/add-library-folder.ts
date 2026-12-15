import type {LibraryFolder} from '../../shared/model/library-folder';
import {failure, success, type Result} from '../../shared/result';
import type {Clock} from '../ports/clock';
import type {LibraryFolderRepository} from '../ports/library-folder-repository';

export interface AddLibraryFolderDependencies {
  readonly libraryFolders: LibraryFolderRepository;
  readonly clock: Clock;
}

export function addLibraryFolder(
  {libraryFolders, clock}: AddLibraryFolderDependencies,
  folderPath: string,
): Result<LibraryFolder, 'folderAlreadyAdded'> {
  if (libraryFolders.findByPath(folderPath) !== undefined) {
    return failure('folderAlreadyAdded');
  }
  return success(libraryFolders.add(folderPath, clock()));
}
