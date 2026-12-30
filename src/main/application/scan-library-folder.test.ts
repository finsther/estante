import {join} from 'node:path';
import {beforeEach, describe, expect, it, vi} from 'vitest';
import type {LibraryFolderListing} from '../../shared/worker-protocol';
import {openDatabase} from '../infrastructure/database/open-database';
import {SqliteGameRepository} from '../infrastructure/database/sqlite-game-repository';
import {SqliteLibraryFolderRepository} from '../infrastructure/database/sqlite-library-folder-repository';
import type {LibraryEvents} from '../ports/library-events';
import type {LibraryFolderScanner} from '../ports/library-folder-scanner';
import {addLibraryFolder} from './add-library-folder';
import {removeLibraryFolder} from './remove-library-folder';
import {createScanLibraryFolder, type ScanLibraryFolderDependencies} from './scan-library-folder';

const scannedAt = new Date('2026-12-15T10:00:00Z');

function gameFolder(name: string, ...executableNames: string[]) {
  return {
    name,
    path: `/games/${name}`,
    executables: executableNames.map(executableName => ({
      relativePath: executableName,
      absolutePath: `/games/${name}/${executableName}`,
      sizeInBytes: 1,
    })),
  };
}

function scannerReturning(listing: LibraryFolderListing): LibraryFolderScanner {
  return {
    list: (libraryFolderPath, onProgress) => {
      onProgress({scannedFolderCount: 1, totalFolderCount: 1});
      return Promise.resolve(listing);
    },
  };
}

let dependencies: Omit<ScanLibraryFolderDependencies, 'scanner'>;
let scanProgressed: LibraryEvents['scanProgressed'];
let libraryChanged: LibraryEvents['libraryChanged'];

describe('scanLibraryFolder', () => {
  beforeEach(async () => {
    const database = await openDatabase({
      databasePath: ':memory:',
      backupPath: ':memory:',
      migrationsFolder: join(import.meta.dirname, '../infrastructure/database/migrations'),
    });
    scanProgressed = vi.fn();
    libraryChanged = vi.fn();
    dependencies = {
      libraryFolders: new SqliteLibraryFolderRepository(database),
      games: new SqliteGameRepository(database),
      events: {scanProgressed, libraryChanged},
      clock: () => scannedAt,
    };
  });

  function addGamesFolder(): number {
    const result = addLibraryFolder(dependencies, '/games');
    if (!result.ok) {
      throw new Error('The test folder could not be added');
    }
    return result.value.id;
  }

  it('adds one game per folder that has a playable executable', async () => {
    const libraryFolderId = addGamesFolder();
    const scanLibraryFolder = createScanLibraryFolder({
      ...dependencies,
      scanner: scannerReturning({
        isFound: true,
        gameFolders: [
          gameFolder('Celeste', 'Celeste.exe', 'unins000.exe'),
          gameFolder('Tools', 'vc_redist.x64.exe'),
        ],
      }),
    });

    await expect(scanLibraryFolder(libraryFolderId)).resolves.toEqual({
      ok: true,
      value: {addedGameCount: 1},
    });
    expect(dependencies.games.list()).toEqual([
      expect.objectContaining({name: 'Celeste', executablePath: '/games/Celeste/Celeste.exe'}),
    ]);
    expect(dependencies.libraryFolders.findById(libraryFolderId)).toMatchObject({
      lastScannedAt: scannedAt,
      isFound: true,
    });
    expect(scanProgressed).toHaveBeenCalledWith({
      libraryFolderId,
      scannedFolderCount: 1,
      totalFolderCount: 1,
    });
    expect(libraryChanged).toHaveBeenCalledOnce();
  });

  it('does not add a game twice when the folder is scanned again', async () => {
    const libraryFolderId = addGamesFolder();
    const scanLibraryFolder = createScanLibraryFolder({
      ...dependencies,
      scanner: scannerReturning({
        isFound: true,
        gameFolders: [gameFolder('Celeste', 'Celeste.exe')],
      }),
    });

    await scanLibraryFolder(libraryFolderId);
    await expect(scanLibraryFolder(libraryFolderId)).resolves.toEqual({
      ok: true,
      value: {addedGameCount: 0},
    });
    expect(dependencies.games.list()).toHaveLength(1);
  });

  it('keeps the games of a folder that disappeared and marks it as not found', async () => {
    const libraryFolderId = addGamesFolder();
    await createScanLibraryFolder({
      ...dependencies,
      scanner: scannerReturning({
        isFound: true,
        gameFolders: [gameFolder('Celeste', 'Celeste.exe')],
      }),
    })(libraryFolderId);

    await createScanLibraryFolder({...dependencies, scanner: scannerReturning({isFound: false})})(
      libraryFolderId,
    );

    expect(dependencies.libraryFolders.findById(libraryFolderId)?.isFound).toBe(false);
    expect(dependencies.games.list()).toHaveLength(1);
  });

  it('brings the games of a removed folder back with everything saved about them', async () => {
    const scanner = scannerReturning({
      isFound: true,
      gameFolders: [gameFolder('Celeste', 'Celeste.exe'), gameFolder('Hades', 'Hades.exe')],
    });
    const scanLibraryFolder = createScanLibraryFolder({...dependencies, scanner});
    const removedFolderId = addGamesFolder();
    await scanLibraryFolder(removedFolderId);
    const [celeste, hades] = dependencies.games.list();
    dependencies.games.setFavorite(celeste?.id ?? 0, true);
    dependencies.games.setHidden(hades?.id ?? 0, true);

    removeLibraryFolder(dependencies, removedFolderId);
    expect(dependencies.games.list()).toEqual([]);

    const libraryFolderId = addGamesFolder();
    await scanLibraryFolder(libraryFolderId);

    expect(dependencies.games.list()).toEqual([{...celeste, isFavorite: true}]);
    expect(dependencies.libraryFolders.findById(libraryFolderId)?.gameCount).toBe(1);
  });

  it('runs a single scan when the same folder is requested twice at once', async () => {
    const libraryFolderId = addGamesFolder();
    const scanner = scannerReturning({isFound: true, gameFolders: []});
    const listSpy = vi.spyOn(scanner, 'list');
    const scanLibraryFolder = createScanLibraryFolder({...dependencies, scanner});

    await Promise.all([scanLibraryFolder(libraryFolderId), scanLibraryFolder(libraryFolderId)]);

    expect(listSpy).toHaveBeenCalledOnce();
  });

  it('stops showing a folder as being scanned when the scan fails', async () => {
    const libraryFolderId = addGamesFolder();
    const scanLibraryFolder = createScanLibraryFolder({
      ...dependencies,
      scanner: {
        list: (libraryFolderPath, onProgress) => {
          onProgress({scannedFolderCount: 3, totalFolderCount: 40});
          return Promise.reject(new Error('The worker stopped'));
        },
      },
    });

    await expect(scanLibraryFolder(libraryFolderId)).rejects.toThrow('The worker stopped');

    expect(scanProgressed).toHaveBeenLastCalledWith({
      libraryFolderId,
      scannedFolderCount: 0,
      totalFolderCount: 0,
    });
  });

  it('rejects a folder that is not in the library', async () => {
    const scanLibraryFolder = createScanLibraryFolder({
      ...dependencies,
      scanner: scannerReturning({isFound: true, gameFolders: []}),
    });

    await expect(scanLibraryFolder(404)).resolves.toEqual({
      ok: false,
      error: {code: 'unknownLibraryFolder'},
    });
  });

  it('refuses to add the same folder twice', () => {
    addGamesFolder();

    expect(addLibraryFolder(dependencies, '/games')).toEqual({
      ok: false,
      error: {code: 'folderAlreadyAdded'},
    });
  });
});
