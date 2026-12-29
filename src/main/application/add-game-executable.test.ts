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
    dependencies = {...library, clock: () => addedAt};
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
