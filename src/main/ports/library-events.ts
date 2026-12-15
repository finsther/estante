import type {LibraryScanProgress} from '../../shared/model/library-folder';

export interface LibraryEvents {
  scanProgressed(progress: LibraryScanProgress): void;
  libraryChanged(): void;
}
