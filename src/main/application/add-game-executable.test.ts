import {beforeEach, describe, expect, it} from 'vitest';
import {createInMemoryLibrary} from '../testing/in-memory-library';
import {addGameExecutable, type AddGameExecutableDependencies} from './add-game-executable';
import {removeLibraryFolder} from './remove-library-folder';

const addedAt = new Date('2026-12-16T10:00:00Z');

let library: Awaited<ReturnType<typeof createInMemoryLibrary>>;
let dependencies: AddGameExecutableDependencies;

describe('addGameExecutable', () => {
  beforeEach(async () => {
    library = await createInMemoryLibrary();
    dependencies = {
      ...library,
      clock: () => addedAt,
      isSharedFolder: folderPath => folderPath === '/downloads',
    };
  });

  it('adds a game named after the folder of its executable', () => {
    const result = addGameExecutable(
      dependencies,
      '/programs/Neverness To Everness/NTEGlobalLauncher.exe',
    );

    expect(result.ok).toBe(true);
    expect(library.games.list()).toMatchObject([
      {
        name: 'Neverness To Everness',
        executablePath: '/programs/Neverness To Everness/NTEGlobalLauncher.exe',
        addedAt,
      },
    ]);
    expect(library.libraryChanged).toHaveBeenCalledOnce();
  });

  it('refuses a game that is already in the library', () => {
    addGameExecutable(dependencies, '/games/Celeste/Celeste.exe');

    expect(addGameExecutable(dependencies, '/games/Celeste/Launcher.exe')).toEqual({
      ok: false,
      error: {code: 'gameAlreadyInLibrary'},
    });
    expect(library.games.list()).toHaveLength(1);
  });

  it('brings back a removed game with the executable just chosen', () => {
    const added = addGameExecutable(dependencies, '/games/Celeste/Celeste.exe');
    if (!added.ok) {
      throw new Error('The test game could not be added');
    }
    library.games.setHidden(added.value.gameId, true);

    expect(addGameExecutable(dependencies, '/games/Celeste/Launcher.exe')).toEqual({
      ok: true,
      value: {gameId: added.value.gameId},
    });
    expect(library.games.list()).toMatchObject([
      {id: added.value.gameId, executablePath: '/games/Celeste/Launcher.exe'},
    ]);
  });

  it('tells apart the games of a folder they share and names each after its executable', () => {
    addGameExecutable(dependencies, '/downloads/Celeste.exe');

    expect(addGameExecutable(dependencies, '/downloads/Hollow Knight.exe').ok).toBe(true);
    expect(library.games.list()).toMatchObject([
      {name: 'Celeste', gameFolderPath: '/downloads', executablePath: '/downloads/Celeste.exe'},
      {name: 'Hollow Knight', executablePath: '/downloads/Hollow Knight.exe'},
    ]);
    expect(addGameExecutable(dependencies, '/downloads/Celeste.exe')).toEqual({
      ok: false,
      error: {code: 'gameAlreadyInLibrary'},
    });
  });

  it('knows a shared executable that an earlier version added by its folder', () => {
    library.games.addLocalGame({
      libraryFolderId: null,
      gameFolderPath: '/downloads',
      executablePath: '/downloads/Celeste.exe',
      addedAt,
    });

    expect(addGameExecutable(dependencies, '/downloads/Celeste.exe').ok).toBe(false);
    expect(addGameExecutable(dependencies, '/downloads/Hades.exe').ok).toBe(true);
  });

  it('brings back a game whose folder was removed', () => {
    const libraryFolder = library.libraryFolders.add('/games', addedAt);
    const gameId = library.games.addLocalGame({
      libraryFolderId: libraryFolder.id,
      gameFolderPath: '/games/Celeste',
      executablePath: '/games/Celeste/Celeste.exe',
      addedAt,
    });
    removeLibraryFolder(library, libraryFolder.id);

    expect(addGameExecutable(dependencies, '/games/Celeste/Celeste.exe')).toEqual({
      ok: true,
      value: {gameId},
    });
    expect(library.games.list()).toMatchObject([{id: gameId}]);
  });
});
