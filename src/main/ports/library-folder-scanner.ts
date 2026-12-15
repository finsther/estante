import type {LibraryFolderListing} from '../../shared/worker-protocol';

export interface FolderScanProgress {
  readonly scannedFolderCount: number;
  readonly totalFolderCount: number;
}

export interface LibraryFolderScanner {
  list(
    libraryFolderPath: string,
    onProgress: (progress: FolderScanProgress) => void,
  ): Promise<LibraryFolderListing>;
}
