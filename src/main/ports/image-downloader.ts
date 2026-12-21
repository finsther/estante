export interface DownloadedImage {
  readonly bytes: Uint8Array;
  readonly fileExtension: string;
}

export interface ImageDownloader {
  // Resolves to undefined when the address does not serve an image; rejects when it cannot be reached.
  download(imageUrl: string): Promise<DownloadedImage | undefined>;
}
