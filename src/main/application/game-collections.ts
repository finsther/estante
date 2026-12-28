import {failure, success, type Result} from '../../shared/result';
import type {Clock} from '../ports/clock';
import type {GameCollectionRepository} from '../ports/game-collection-repository';
import type {LibraryEvents} from '../ports/library-events';

export interface GameCollectionDependencies {
  readonly collections: GameCollectionRepository;
  readonly events: LibraryEvents;
}

export interface CreateGameCollectionDependencies extends GameCollectionDependencies {
  readonly clock: Clock;
}

const ignoringCase = new Intl.Collator(undefined, {sensitivity: 'accent'});

function isNameUsed(
  collections: GameCollectionRepository,
  name: string,
  renamedCollectionId?: number,
): boolean {
  return collections
    .list()
    .some(
      collection =>
        collection.id !== renamedCollectionId && ignoringCase.compare(collection.name, name) === 0,
    );
}

export function createGameCollection(
  {collections, events, clock}: CreateGameCollectionDependencies,
  name: string,
  firstGameId: number,
): Result<undefined, 'nameAlreadyUsed' | 'unknownGame'> {
  if (isNameUsed(collections, name)) {
    return failure('nameAlreadyUsed');
  }
  if (!collections.add(name, firstGameId, clock())) {
    return failure('unknownGame');
  }
  events.libraryChanged();
  return success(undefined);
}

export function renameGameCollection(
  {collections, events}: GameCollectionDependencies,
  collectionId: number,
  name: string,
): Result<undefined, 'nameAlreadyUsed' | 'unknownCollection'> {
  if (isNameUsed(collections, name, collectionId)) {
    return failure('nameAlreadyUsed');
  }
  if (!collections.rename(collectionId, name)) {
    return failure('unknownCollection');
  }
  events.libraryChanged();
  return success(undefined);
}

export function removeGameCollection(
  {collections, events}: GameCollectionDependencies,
  collectionId: number,
): Result<undefined, 'unknownCollection'> {
  if (!collections.remove(collectionId)) {
    return failure('unknownCollection');
  }
  events.libraryChanged();
  return success(undefined);
}

export function setGameInCollection(
  {collections, events}: GameCollectionDependencies,
  collectionId: number,
  gameId: number,
  isInCollection: boolean,
): Result<undefined, 'unknownCollectionOrGame'> {
  if (!collections.setGame(collectionId, gameId, isInCollection)) {
    return failure('unknownCollectionOrGame');
  }
  events.libraryChanged();
  return success(undefined);
}
