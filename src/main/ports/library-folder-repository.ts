import type {LibraryFolder} from '../../shared/model/library-folder';

export interface LibraryFolderRepository {
  list(): LibraryFolder[];
  findById(id: number): LibraryFolder | undefined;
  findByPath(path: string): LibraryFolder | undefined;
  add(path: string, addedAt: Date): LibraryFolder;
  recordScan(id: number, scannedAt: Date, isFound: boolean): void;
  // Its games leave the library, but everything saved about them stays for when they come back.
  removeWithItsGames(id: number): boolean;
}
