import {beforeEach, describe, expect, it} from 'vitest';
import {createInMemoryLibrary} from '../testing/in-memory-library';
import {
  createGameCollection,
  removeGameCollection,
  renameGameCollection,
  setGameInCollection,
} from './game-collections';

const unknownId = 99;
const succeeded = {ok: true, value: undefined};

let library: Awaited<ReturnType<typeof createLibrary>>;
let celesteId: number;
let hadesId: number;

async function createLibrary() {
  return {...(await createInMemoryLibrary()), clock: () => new Date('2026-12-28T10:00:00Z')};
}

function addGame(name: string): number {
  return library.games.addLocalGame({
    libraryFolderId: null,
    gameFolderPath: `/games/${name}`,
    executablePath: `/games/${name}/${name}.exe`,
    addedAt: new Date('2026-12-16T10:00:00Z'),
  });
}

function collectionId(name: string): number {
  return library.collections.list().find(collection => collection.name === name)?.id ?? unknownId;
}

describe('game collections', () => {
  beforeEach(async () => {
    library = await createLibrary();
    celesteId = addGame('Celeste');
    hadesId = addGame('Hades');
  });

  it('creates collections with their first game and lists them by name', () => {
    expect(createGameCollection(library, 'Pendientes', celesteId)).toEqual(succeeded);
    expect(createGameCollection(library, 'Con amigos', hadesId)).toEqual(succeeded);

    expect(library.collections.list()).toMatchObject([
      {name: 'Con amigos', gameIds: [hadesId]},
      {name: 'Pendientes', gameIds: [celesteId]},
    ]);
    expect(library.libraryChanged).toHaveBeenCalledTimes(2);
  });

  it('adds a game to several collections and takes it out of one', () => {
    createGameCollection(library, 'Pendientes', celesteId);
    createGameCollection(library, 'Con amigos', hadesId);
    const pendingId = collectionId('Pendientes');

    expect(setGameInCollection(library, pendingId, hadesId, true)).toEqual(succeeded);
    expect(setGameInCollection(library, pendingId, hadesId, true)).toEqual(succeeded);
    expect(setGameInCollection(library, pendingId, celesteId, false)).toEqual(succeeded);

    expect(library.collections.list()).toMatchObject([
      {name: 'Con amigos', gameIds: [hadesId]},
      {name: 'Pendientes', gameIds: [hadesId]},
    ]);
  });

  it('renames a collection, but not to the name of another one', () => {
    createGameCollection(library, 'Pendientes', celesteId);
    createGameCollection(library, 'Con amigos', hadesId);
    const pendingId = collectionId('Pendientes');
    const nameAlreadyUsed = {ok: false, error: {code: 'nameAlreadyUsed'}};

    expect(renameGameCollection(library, pendingId, 'con AMIGOS')).toEqual(nameAlreadyUsed);
    expect(createGameCollection(library, 'pendientes', hadesId)).toEqual(nameAlreadyUsed);
    expect(renameGameCollection(library, pendingId, 'PENDIENTES')).toEqual(succeeded);
    expect(collectionId('PENDIENTES')).toBe(pendingId);
  });

  it('removes a collection and keeps its games', () => {
    createGameCollection(library, 'Pendientes', celesteId);

    expect(removeGameCollection(library, collectionId('Pendientes'))).toEqual(succeeded);
    expect(library.collections.list()).toEqual([]);
    expect(library.games.list()).toHaveLength(2);
  });

  it('reports collections and games that do not exist', () => {
    createGameCollection(library, 'Pendientes', celesteId);
    library.libraryChanged.mockClear();
    const unknownCollection = {ok: false, error: {code: 'unknownCollection'}};
    const unknownCollectionOrGame = {ok: false, error: {code: 'unknownCollectionOrGame'}};

    expect(createGameCollection(library, 'Con amigos', unknownId)).toEqual({
      ok: false,
      error: {code: 'unknownGame'},
    });
    expect(renameGameCollection(library, unknownId, 'Terminados')).toEqual(unknownCollection);
    expect(removeGameCollection(library, unknownId)).toEqual(unknownCollection);
    expect(setGameInCollection(library, unknownId, celesteId, true)).toEqual(
      unknownCollectionOrGame,
    );
    expect(setGameInCollection(library, collectionId('Pendientes'), unknownId, true)).toEqual(
      unknownCollectionOrGame,
    );
    expect(library.collections.list()).toHaveLength(1);
    expect(library.libraryChanged).not.toHaveBeenCalled();
  });
});
