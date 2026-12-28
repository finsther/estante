import type {Clock} from '../ports/clock';
import type {GameImageRepository, ProviderImageKind} from '../ports/game-image-repository';
import type {ImageDownloader} from '../ports/image-downloader';
import type {ImageFileStore} from '../ports/image-file-store';
import type {LibraryEvents} from '../ports/library-events';
import {runOnePassAtATime} from './run-one-pass-at-a-time';

export interface DownloadProviderImagesDependencies {
  readonly kind: ProviderImageKind;
  readonly images: Pick<
    GameImageRepository,
    'listProviderImagesAwaitingDownload' | 'saveProviderImage'
  >;
  readonly downloader: ImageDownloader;
  readonly files: ImageFileStore;
  readonly events: Pick<LibraryEvents, 'libraryChanged'>;
  readonly clock: Clock;
}

export type DownloadProviderImages = () => Promise<void>;

const fileNamePrefixes: Record<ProviderImageKind, string> = {
  banner: 'banner',
  cover: 'provider-cover',
};

export function createDownloadProviderImages(
  dependencies: DownloadProviderImagesDependencies,
): DownloadProviderImages {
  return runOnePassAtATime(() => downloadAwaitingImages(dependencies));
}

// An address that serves no image is tried again on the next pass; an unreachable one stops this pass.
async function downloadAwaitingImages({
  kind,
  images,
  downloader,
  files,
  events,
  clock,
}: DownloadProviderImagesDependencies): Promise<void> {
  for (const {gameId, imageUrl, previousFileName} of images.listProviderImagesAwaitingDownload(
    kind,
  )) {
    const image = await downloader.download(imageUrl);
    if (image === undefined) {
      continue;
    }
    const savedAt = clock();
    // The time in the name gives every new image its own address, so no stale copy is shown.
    const fileName = `${fileNamePrefixes[kind]}-${String(gameId)}-${String(savedAt.getTime())}.${image.fileExtension}`;
    await files.save(fileName, image.bytes);
    images.saveProviderImage(gameId, kind, {sourceUrl: imageUrl, fileName, savedAt});
    if (previousFileName !== undefined) {
      await files.remove(previousFileName);
    }
    events.libraryChanged();
  }
}
