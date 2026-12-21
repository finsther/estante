import type {MetadataProviderId} from '../../shared/model/game';
import type {Clock} from '../ports/clock';
import type {GameImageRepository} from '../ports/game-image-repository';
import type {ImageDownloader} from '../ports/image-downloader';
import type {ImageFileStore} from '../ports/image-file-store';
import type {LibraryEvents} from '../ports/library-events';
import {runOnePassAtATime} from './run-one-pass-at-a-time';

export interface DownloadGameBannersDependencies {
  readonly provider: MetadataProviderId;
  readonly images: GameImageRepository;
  readonly downloader: ImageDownloader;
  readonly files: ImageFileStore;
  readonly events: Pick<LibraryEvents, 'libraryChanged'>;
  readonly clock: Clock;
}

export type DownloadGameBanners = () => Promise<void>;

export function createDownloadGameBanners(
  dependencies: DownloadGameBannersDependencies,
): DownloadGameBanners {
  return runOnePassAtATime(() => downloadAwaitingBanners(dependencies));
}

// An address that serves no image is tried again on the next pass; an unreachable one stops this pass.
async function downloadAwaitingBanners({
  provider,
  images,
  downloader,
  files,
  events,
  clock,
}: DownloadGameBannersDependencies): Promise<void> {
  for (const banner of images.listBannersAwaitingDownload(provider)) {
    const image = await downloader.download(banner.imageUrl);
    if (image === undefined) {
      continue;
    }
    const savedAt = clock();
    // The time in the name gives every new banner its own address, so no stale copy is shown.
    const fileName = `banner-${String(banner.gameId)}-${String(savedAt.getTime())}.${image.fileExtension}`;
    await files.save(fileName, image.bytes);
    images.saveBanner(banner.gameId, {sourceUrl: banner.imageUrl, fileName, savedAt});
    if (banner.previousFileName !== undefined) {
      await files.remove(banner.previousFileName);
    }
    events.libraryChanged();
  }
}
