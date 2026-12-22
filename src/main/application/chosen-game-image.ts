import {pathToFileURL} from 'node:url';
import type {ChosenImageKind} from '../../shared/model/game';
import {failure, success, type Result} from '../../shared/result';
import type {ChosenImageReader} from '../ports/chosen-image-reader';
import type {Clock} from '../ports/clock';
import type {GameImageRepository} from '../ports/game-image-repository';
import type {GameRepository} from '../ports/game-repository';
import type {ImageFileStore} from '../ports/image-file-store';
import type {LibraryEvents} from '../ports/library-events';

export interface ChosenGameImageDependencies {
  readonly games: GameRepository;
  readonly images: GameImageRepository;
  readonly chosenImages: ChosenImageReader;
  readonly files: ImageFileStore;
  readonly events: LibraryEvents;
  readonly clock: Clock;
}

// Twice the widest each image is drawn, so it stays sharp on high-density displays.
const imageFormats: Record<ChosenImageKind, {maximumWidth: number; fileNamePrefix: string}> = {
  cover: {maximumWidth: 800, fileNamePrefix: 'cover'},
  banner: {maximumWidth: 2560, fileNamePrefix: 'chosen-banner'},
};

// The file name changes with each image, so the window never shows an older one it has cached.
export async function chooseGameImage(
  {games, images, chosenImages, files, events, clock}: ChosenGameImageDependencies,
  gameId: number,
  kind: ChosenImageKind,
  imagePath: string,
): Promise<Result<undefined, 'unknownGame' | 'unreadableImage'>> {
  if (games.findLaunchDetails(gameId) === undefined) {
    return failure('unknownGame');
  }
  const {maximumWidth, fileNamePrefix} = imageFormats[kind];
  const image = await chosenImages.read(imagePath, maximumWidth);
  if (image === undefined) {
    return failure('unreadableImage');
  }
  const savedAt = clock();
  const fileName = `${fileNamePrefix}-${String(gameId)}-${String(savedAt.getTime())}.${image.extension}`;
  const previousFileName = images.findChosenImageFileName(gameId, kind);
  await files.save(fileName, image.bytes);
  images.saveChosenImage(gameId, kind, {
    sourceUrl: pathToFileURL(imagePath).href,
    fileName,
    savedAt,
  });
  if (previousFileName !== undefined) {
    await files.remove(previousFileName);
  }
  events.libraryChanged();
  return success(undefined);
}

export async function removeChosenGameImage(
  {games, images, files, events}: Omit<ChosenGameImageDependencies, 'chosenImages' | 'clock'>,
  gameId: number,
  kind: ChosenImageKind,
): Promise<Result<undefined, 'unknownGame'>> {
  if (games.findLaunchDetails(gameId) === undefined) {
    return failure('unknownGame');
  }
  const fileName = images.findChosenImageFileName(gameId, kind);
  if (fileName !== undefined) {
    images.removeChosenImage(gameId, kind);
    await files.remove(fileName);
    events.libraryChanged();
  }
  return success(undefined);
}
