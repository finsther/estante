import {pathToFileURL} from 'node:url';
import {failure, success, type Result} from '../../shared/result';
import type {Clock} from '../ports/clock';
import type {CoverImageReader} from '../ports/cover-image-reader';
import type {GameImageRepository} from '../ports/game-image-repository';
import type {GameRepository} from '../ports/game-repository';
import type {ImageFileStore} from '../ports/image-file-store';
import type {LibraryEvents} from '../ports/library-events';

export interface GameCoverDependencies {
  readonly games: GameRepository;
  readonly images: GameImageRepository;
  readonly coverImages: CoverImageReader;
  readonly files: ImageFileStore;
  readonly events: LibraryEvents;
  readonly clock: Clock;
}

// The file name changes with each cover, so the window never shows an older one it has cached.
export async function setGameCover(
  {games, images, coverImages, files, events, clock}: GameCoverDependencies,
  gameId: number,
  imagePath: string,
): Promise<Result<undefined, 'unknownGame' | 'unreadableImage'>> {
  if (games.findLaunchDetails(gameId) === undefined) {
    return failure('unknownGame');
  }
  const cover = await coverImages.read(imagePath);
  if (cover === undefined) {
    return failure('unreadableImage');
  }
  const savedAt = clock();
  const fileName = `cover-${String(gameId)}-${String(savedAt.getTime())}.${cover.extension}`;
  const previousFileName = images.findCoverFileName(gameId);
  await files.save(fileName, cover.bytes);
  images.saveCover(gameId, {sourceUrl: pathToFileURL(imagePath).href, fileName, savedAt});
  if (previousFileName !== undefined) {
    await files.remove(previousFileName);
  }
  events.libraryChanged();
  return success(undefined);
}

export async function removeGameCover(
  {games, images, files, events}: Omit<GameCoverDependencies, 'coverImages' | 'clock'>,
  gameId: number,
): Promise<Result<undefined, 'unknownGame'>> {
  if (games.findLaunchDetails(gameId) === undefined) {
    return failure('unknownGame');
  }
  const fileName = images.findCoverFileName(gameId);
  if (fileName !== undefined) {
    images.removeCover(gameId);
    await files.remove(fileName);
    events.libraryChanged();
  }
  return success(undefined);
}
