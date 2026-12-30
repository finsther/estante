import {beforeEach, describe, expect, it, vi} from 'vitest';
import type {GameCoverProvider} from '../ports/game-cover-provider';
import {createInMemoryLibrary} from '../testing/in-memory-library';
import {createSyncGameCovers} from './sync-game-covers';

const firstSync = new Date('2026-12-24T12:00:00Z');
const sixDaysLater = new Date('2026-12-30T12:00:00Z');
const oneWeekLater = new Date('2026-12-31T12:00:00Z');
const preyCover = {
  providerGameId: '19531',
  imageUrl: 'https://images.igdb.com/igdb/image/upload/t_1080p/preycover.jpg',
};

let library: Awaited<ReturnType<typeof createInMemoryLibrary>>;
let gameId: number;
let now: Date;
const findCover = vi.fn<GameCoverProvider['findCover']>();

function sync() {
  return createSyncGameCovers({
    games: library.games,
    covers: library.covers,
    coverProvider: {current: () => ({findCover})},
    clock: () => now,
  })();
}

function matchInRawg(releaseYear: number): void {
  library.metadata.saveProviderGame(
    gameId,
    'rawg',
    {
      providerGameId: '1',
      sourceUrl: 'https://rawg.io/games/prey',
      metadata: {
        provider: 'rawg',
        name: 'Prey',
        genres: [],
        developers: [],
        releaseYear,
        description: null,
        rating: null,
      },
      bannerImageUrl: null,
      rawData: {},
    },
    now,
  );
}

function awaitingImageUrls() {
  return library.images.listProviderImagesAwaitingDownload('cover').map(({imageUrl}) => imageUrl);
}

describe('syncing game covers', () => {
  beforeEach(async () => {
    library = await createInMemoryLibrary();
    now = firstSync;
    gameId = library.games.addLocalGame({
      libraryFolderId: null,
      gameFolderPath: '/games/Prey',
      executablePath: '/games/Prey/Prey.exe',
      addedAt: firstSync,
    });
    findCover.mockReset().mockResolvedValue(preyCover);
  });

  it('looks up each game once and leaves its cover ready to download', async () => {
    await sync();
    await sync();

    expect(findCover).toHaveBeenCalledExactlyOnceWith({name: 'Prey', releaseYear: null});
    expect(awaitingImageUrls()).toEqual([preyCover.imageUrl]);
  });

  it('does nothing until there are credentials', async () => {
    await createSyncGameCovers({
      games: library.games,
      covers: library.covers,
      coverProvider: {current: () => undefined},
      clock: () => now,
    })();

    expect(library.covers.findSearch(gameId)).toBeUndefined();
  });

  it('looks up a game again when it turns out to be another one', async () => {
    matchInRawg(2006);
    await sync();
    matchInRawg(2017);
    await sync();

    expect(findCover.mock.calls).toEqual([
      [{name: 'Prey', releaseYear: 2006}],
      [{name: 'Prey', releaseYear: 2017}],
    ]);
  });

  it('keeps the search when the user gives the game another name', async () => {
    await sync();
    library.edits.save(gameId, {name: 'Mi Prey'});
    await sync();

    expect(findCover).toHaveBeenCalledOnce();
  });

  it('looks for a missing cover again after a week', async () => {
    findCover.mockResolvedValue(undefined);
    await sync();
    now = sixDaysLater;
    await sync();
    expect(findCover).toHaveBeenCalledOnce();

    now = oneWeekLater;
    await sync();
    expect(findCover).toHaveBeenCalledTimes(2);
    expect(awaitingImageUrls()).toEqual([]);
  });

  it('goes on with the next games when the provider answers wrongly about one', async () => {
    library.games.addLocalGame({
      libraryFolderId: null,
      gameFolderPath: '/games/Another',
      executablePath: '/games/Another/Another.exe',
      addedAt: firstSync,
    });
    findCover.mockRejectedValueOnce(new Error('Unexpected answer'));

    await expect(sync()).rejects.toThrow('Unexpected answer');

    expect(awaitingImageUrls()).toEqual([preyCover.imageUrl]);
  });

  it('leaves the game awaiting when the provider cannot be reached', async () => {
    findCover.mockRejectedValueOnce(new Error('getaddrinfo ENOTFOUND api.igdb.com'));

    await expect(sync()).rejects.toThrow('ENOTFOUND');
    await sync();

    expect(awaitingImageUrls()).toEqual([preyCover.imageUrl]);
  });
});
