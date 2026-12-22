export interface PreparedCover {
  readonly bytes: Uint8Array;
  readonly extension: 'jpg' | 'png';
}

export interface CoverImageReader {
  read(filePath: string): Promise<PreparedCover | undefined>;
}
