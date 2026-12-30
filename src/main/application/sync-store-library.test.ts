import {beforeEach, describe, expect, it} from 'vitest';
import type {InstalledStoreGame, StoreLibrary, StoreLibraryListing} from '../ports/store-library';
import {createInMemoryLibrary} from '../testing/in-memory-library';
import {addGameExecutable} from './add-game-executable';
import {addLibraryFolder} from './add-library-folder';
import {changeGameExecutable} from './change-game-executable';
import {removeLibraryFolder} from './remove-library-folder';
import {createScanLibraryFolder} from './scan-library-folder';
import {setGameInLibrary} from './set-game-in-library';
import {createSyncStoreLibrary, type SyncStoreLibrary} from './sync-store-library';

const addedAt = new Date('2026-12-22T10:00:00Z');
const minute = 60_000;

const hollowKnight: InstalledStoreGame = {
  storeGameId: '100',
  name: 'Hollow Knight',
  gameFolderPath: 'D:\\SteamLibrary\\steamapps\\common\\HollowKnight',
};
const hollowKnightExecutable = `${hollowKnight.gameFolderPath}\\hollow_knight.exe`;

let library: Awaited<ReturnType<typeof createInMemoryLibrary>>;
let listing: StoreLibraryListing | undefined;
let epicListing: StoreLibraryListing | undefined;
let syncSteamLibrary: () => ReturnType<SyncStoreLibrary>;
let syncEpicLibrary: () => ReturnType<SyncStoreLibrary>;

function onlyGameId(): number {
  const [game] = library.games.list();
  if (game === undefined) {
    throw new Error('The library is empty');
  }
  return game.id;
}

function addPlaytime(gameId: number): void {
  library.sessions.start(gameId, addedAt, new Date(addedAt.getTime() + 10 * minute));
}

function installed(...installedGames: InstalledStoreGame[]): StoreLibraryListing {
  return {installedGames, undecidedGameIds: []};
}

describe('syncStoreLibrary', () => {
  beforeEach(async () => {
    library = await createInMemoryLibrary();
    listing = installed(hollowKnight);
    epicListing = installed();
    const missingStore: StoreLibrary = {list: () => Promise.resolve(undefined)};
    const syncStoreLibrary = createSyncStoreLibrary({
      ...library,
      storeLibraries: {
        steam: {list: () => Promise.resolve(listing)},
        epic: {list: () => Promise.resolve(epicListing)},
        gog: missingStore,
      },
      clock: () => addedAt,
    });
    syncSteamLibrary = () => syncStoreLibrary('steam');
    syncEpicLibrary = () => syncStoreLibrary('epic');
  });

  it('adds the installed games once, however many times it runs', async () => {
    await expect(syncSteamLibrary()).resolves.toEqual({ok: true, value: {addedGameCount: 1}});
    await expect(syncSteamLibrary()).resolves.toEqual({ok: true, value: {addedGameCount: 0}});

    expect(library.games.list()).toMatchObject([
      {
        name: 'Hollow Knight',
        store: 'steam',
        executablePath: null,
        gameFolderPath: hollowKnight.gameFolderPath,
        addedAt,
      },
    ]);
    expect(library.libraryChanged).toHaveBeenCalledOnce();
  });

  it('runs a single sync when it is asked twice at once', async () => {
    const [first, second] = await Promise.all([syncSteamLibrary(), syncSteamLibrary()]);

    expect(first).toBe(second);
    expect(library.games.list()).toHaveLength(1);
  });

  it('keeps the games of each store apart, even when two stores use the same id', async () => {
    const celeste = {storeGameId: '100', name: 'Celeste', gameFolderPath: 'D:\\Epic\\Celeste'};
    epicListing = installed(celeste);
    const [steamSync, epicSync] = await Promise.all([syncSteamLibrary(), syncEpicLibrary()]);
    expect([steamSync, epicSync]).toEqual([
      {ok: true, value: {addedGameCount: 1}},
      {ok: true, value: {addedGameCount: 1}},
    ]);

    listing = installed();
    await syncSteamLibrary();

    expect(library.games.list()).toMatchObject([{name: 'Celeste', store: 'epic'}]);
  });

  it('does not bring back a game the user removed', async () => {
    await syncSteamLibrary();
    setGameInLibrary(library, onlyGameId(), false);

    await syncSteamLibrary();

    expect(library.games.list()).toEqual([]);
  });

  it('takes an uninstalled game out and brings it back with its playtime', async () => {
    await syncSteamLibrary();
    const gameId = onlyGameId();
    addPlaytime(gameId);

    listing = installed();
    await syncSteamLibrary();
    expect(library.games.list()).toEqual([]);

    listing = installed({...hollowKnight, gameFolderPath: 'E:\\Juegos\\HollowKnight'});
    await expect(syncSteamLibrary()).resolves.toEqual({ok: true, value: {addedGameCount: 0}});
    expect(library.games.list()).toMatchObject([
      {
        id: gameId,
        gameFolderPath: 'E:\\Juegos\\HollowKnight',
        playtime: {totalMilliseconds: 10 * minute},
      },
    ]);
  });

  it('keeps a game Steam cannot tell about and every game when Steam is not found', async () => {
    await syncSteamLibrary();

    listing = {installedGames: [], undecidedGameIds: ['100']};
    await syncSteamLibrary();
    expect(library.games.list()).toHaveLength(1);

    listing = undefined;
    await expect(syncSteamLibrary()).resolves.toEqual({
      ok: false,
      error: {code: 'storeNotFound'},
    });
    expect(library.games.list()).toHaveLength(1);
  });

  it('turns the same game found in a local folder into the Steam one', async () => {
    const libraryFolder = library.libraryFolders.add(
      'D:\\SteamLibrary\\steamapps\\common',
      addedAt,
    );
    const gameId = library.games.addLocalGame({
      libraryFolderId: libraryFolder.id,
      gameFolderPath: hollowKnight.gameFolderPath.toUpperCase(),
      executablePath: hollowKnightExecutable,
      addedAt,
    });
    addPlaytime(gameId);

    await expect(syncSteamLibrary()).resolves.toEqual({ok: true, value: {addedGameCount: 0}});
    removeLibraryFolder(library, libraryFolder.id);

    expect(library.games.list()).toMatchObject([
      {id: gameId, store: 'steam', playtime: {totalMilliseconds: 10 * minute}},
    ]);
  });

  it('is not repeated by scanning the folder where Steam keeps it', async () => {
    await syncSteamLibrary();
    const dependencies = {...library, clock: () => addedAt};
    const folder = addLibraryFolder(dependencies, 'D:\\SteamLibrary\\steamapps\\common');
    const scanLibraryFolder = createScanLibraryFolder({
      ...dependencies,
      scanner: {
        list: () =>
          Promise.resolve({
            isFound: true,
            gameFolders: [
              {
                name: 'HollowKnight',
                path: hollowKnight.gameFolderPath,
                executables: [
                  {
                    relativePath: 'hollow_knight.exe',
                    absolutePath: hollowKnightExecutable,
                    sizeInBytes: 1,
                  },
                ],
              },
            ],
          }),
      },
    });

    await scanLibraryFolder(folder.ok ? folder.value.id : 0);

    expect(library.games.list()).toMatchObject([{store: 'steam'}]);
  });

  it('is not repeated by adding its executable, which brings it back when it was removed', async () => {
    await syncSteamLibrary();
    const gameId = onlyGameId();
    const dependencies = {...library, clock: () => addedAt, isSharedFolder: () => false};

    expect(addGameExecutable(dependencies, hollowKnightExecutable)).toEqual({
      ok: false,
      error: {code: 'gameAlreadyInLibrary'},
    });

    setGameInLibrary(library, gameId, false);
    expect(addGameExecutable(dependencies, hollowKnightExecutable)).toEqual({
      ok: true,
      value: {gameId},
    });
    expect(library.games.list()).toMatchObject([{store: 'steam', executablePath: null}]);
  });

  it('has no executable to change', async () => {
    await syncSteamLibrary();

    expect(changeGameExecutable(library, onlyGameId(), hollowKnightExecutable)).toEqual({
      ok: false,
      error: {code: 'unknownGame'},
    });
  });
});
