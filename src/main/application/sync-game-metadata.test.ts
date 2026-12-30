import {beforeEach, describe, expect, it, vi} from 'vitest';
import type {GameMetadataProvider, ProviderGame} from '../ports/game-metadata-provider';
import {createInMemoryLibrary} from '../testing/in-memory-library';
import {createSyncGameMetadata} from './sync-game-metadata';

const fetchedAt = new Date('2026-12-20T12:00:00Z');

const hollowKnight: ProviderGame = {
  providerGameId: '9767',
  sourceUrl: 'https://rawg.io/games/hollow-knight',
  metadata: {
    provider: 'rawg',
    name: 'Hollow Knight',
    genres: ['Action', 'Indie'],
    developers: ['Team Cherry'],
    releaseYear: 2017,
    description: 'Forge your own path.',
    rating: 4.41,
  },
  bannerImageUrl: 'https://media.rawg.io/media/games/4cf/hollow-knight.jpg',
  rawData: {id: 9767},
};

let library: Awaited<ReturnType<typeof createInMemoryLibrary>>;
let now: Date;
let findGame: ReturnType<typeof vi.fn<GameMetadataProvider['findGame']>>;

function addGame(folderName: string): number {
  return library.games.addLocalGame({
    libraryFolderId: null,
    gameFolderPath: `/games/${folderName}`,
    executablePath: `/games/${folderName}/game.exe`,
    addedAt: fetchedAt,
  });
}

function createSync() {
  return createSyncGameMetadata({
    metadata: library.metadata,
    metadataProviders: {current: () => ({id: 'rawg', findGame})},
    events: library.events,
    clock: () => now,
  });
}

describe('syncGameMetadata', () => {
  beforeEach(async () => {
    library = await createInMemoryLibrary();
    now = fetchedAt;
    findGame = vi.fn<GameMetadataProvider['findGame']>(name =>
      Promise.resolve(name === 'hollow knight' ? hollowKnight : undefined),
    );
  });

  it('names a game after the provider and keeps its details', async () => {
    const gameId = addGame('hollow knight');

    await createSync()();

    expect(library.games.list()).toMatchObject([
      {
        id: gameId,
        name: 'Hollow Knight',
        developers: hollowKnight.metadata.developers,
        metadata: {provider: 'rawg', providerGameId: hollowKnight.providerGameId},
      },
    ]);
    expect(library.metadata.findSourceUrl(gameId, 'rawg')).toBe(hollowKnight.sourceUrl);
    expect(library.libraryChanged).toHaveBeenCalledOnce();
  });

  it('looks a Steam game up by the name in its manifest, not by its folder', async () => {
    const gameId = addGame('HollowKnightGame');
    await createSync()();
    expect(findGame).toHaveBeenLastCalledWith('HollowKnightGame');

    library.games.saveStoreGames({
      store: 'steam',
      newGames: [],
      updatedGames: [
        {
          gameId,
          storeGameId: '367520',
          name: 'hollow knight',
          gameFolderPath: '/games/HollowKnightGame',
        },
      ],
      uninstalledGameIds: [],
      addedAt: fetchedAt,
    });
    await createSync()();

    expect(findGame).toHaveBeenLastCalledWith('hollow knight');
    expect(library.images.listProviderImagesAwaitingDownload('banner')).toMatchObject([
      {gameId, imageUrl: hollowKnight.bannerImageUrl},
    ]);
  });

  it('keeps the folder name and does not ask again for a game the provider does not have', async () => {
    addGame('NTEGlobal');
    const sync = createSync();

    await sync();
    await sync();

    expect(library.games.list()).toMatchObject([{name: 'NTEGlobal', metadata: null}]);
    expect(findGame).toHaveBeenCalledOnce();
    expect(library.libraryChanged).not.toHaveBeenCalled();
  });

  it('looks again a week later for a game the provider did not have', async () => {
    addGame('NTEGlobal');
    const sync = createSync();
    await sync();

    now = new Date(fetchedAt.getTime() + 6 * 24 * 60 * 60 * 1000);
    await sync();
    now = new Date(fetchedAt.getTime() + 8 * 24 * 60 * 60 * 1000);
    await sync();

    expect(findGame).toHaveBeenCalledTimes(2);
  });

  it('leaves games awaiting when the provider cannot be reached', async () => {
    addGame('hollow knight');
    findGame.mockRejectedValueOnce(new Error('offline'));
    const sync = createSync();

    await expect(sync()).rejects.toThrow('offline');
    await sync();

    expect(library.games.list()).toMatchObject([{name: 'Hollow Knight'}]);
  });

  it('goes on with the next games when the provider answers wrongly about one', async () => {
    addGame('Broken');
    const gameId = addGame('hollow knight');
    findGame.mockRejectedValueOnce(new Error('Unexpected answer'));

    await expect(createSync()()).rejects.toThrow('Unexpected answer');

    expect(library.games.list()).toMatchObject([
      {name: 'Broken'},
      {id: gameId, name: 'Hollow Knight'},
    ]);
  });

  it('stops after three failures in a row', async () => {
    for (const name of ['One', 'Two', 'Three', 'Four', 'Five']) {
      addGame(name);
    }
    findGame.mockRejectedValue(new Error('offline'));

    await expect(createSync()()).rejects.toThrow('offline');

    expect(findGame).toHaveBeenCalledTimes(3);
  });

  it('still looks up a game added during a sync that fails', async () => {
    addGame('Broken');
    findGame.mockRejectedValueOnce(new Error('Unexpected answer'));
    const sync = createSync();

    const firstSync = sync();
    addGame('hollow knight');
    await Promise.allSettled([firstSync, sync()]);

    expect(findGame).toHaveBeenLastCalledWith('hollow knight');
  });

  it('runs one more pass for a game added during a sync', async () => {
    addGame('NTEGlobal');
    const sync = createSync();

    const firstSync = sync();
    addGame('hollow knight');
    const secondSync = sync();
    await Promise.all([firstSync, secondSync]);

    expect(secondSync).toBe(firstSync);
    expect(findGame.mock.calls.map(([name]) => name)).toEqual(['NTEGlobal', 'hollow knight']);
  });

  it('leaves every game awaiting while there is no key for the provider', async () => {
    addGame('hollow knight');

    await createSyncGameMetadata({
      metadata: library.metadata,
      metadataProviders: {current: () => undefined},
      events: library.events,
      clock: () => now,
    })();

    expect(library.metadata.listGamesAwaitingMetadata('rawg', now)).toHaveLength(1);
  });

  it('skips games removed from the library', async () => {
    library.games.setHidden(addGame('hollow knight'), true);

    await createSync()();

    expect(findGame).not.toHaveBeenCalled();
  });
});
