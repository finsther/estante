export interface PreparedImage {
  readonly bytes: Uint8Array;
  readonly extension: 'jpg' | 'png';
}

export interface ChosenImageReader {
  read(filePath: string, maximumWidth: number): Promise<PreparedImage | undefined>;
}
