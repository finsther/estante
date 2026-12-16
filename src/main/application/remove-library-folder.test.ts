import {join} from 'node:path';
import {beforeEach, describe, expect, it, vi} from 'vitest';
import {openDatabase} from '../infrastructure/database/open-database';
import {SqliteGameRepository} from '../infrastructure/database/sqlite-game-repository';
import {SqliteLibraryFolderRepository} from '../infrastructure/database/sqlite-library-folder-repository';
import type {LibraryEvents} from '../ports/library-events';
import {removeLibraryFolder} from './remove-library-folder';

const addedAt = new Date('2026-12-15T10:00:00Z');

let libraryFolders: SqliteLibraryFolderRepository;
let games: SqliteGameRepository;
let libraryChanged: LibraryEvents['libraryChanged'];
let events: LibraryEvents;

describe('removeLibraryFolder', () => {
  beforeEach(async () => {
    const database = await openDatabase({
      databasePath: ':memory:',
      backupPath: ':memory:',
      migrationsFolder: join(import.meta.dirname, '../infrastructure/database/migrations'),
    });
    libraryFolders = new SqliteLibraryFolderRepository(database);
    games = new SqliteGameRepository(database);
    libraryChanged = vi.fn();
    events = {scanProgressed: vi.fn(), libraryChanged};
  });

  function addFolderWithGames(folderPath: string, ...gameNames: string[]): number {
    const {id} = libraryFolders.add(folderPath, addedAt);
    games.addLocalGames(
      gameNames.map(gameName => ({
        libraryFolderId: id,
        gameFolderPath: `${folderPath}/${gameName}`,
        executablePath: `${folderPath}/${gameName}/${gameName}.exe`,
        addedAt,
      })),
    );
    return id;
  }

  it('counts the games found in each folder', () => {
    addFolderWithGames('/games', 'Celeste', 'Hollow Knight');
    addFolderWithGames('/empty');

    expect(libraryFolders.list().map(({path, gameCount}) => ({path, gameCount}))).toEqual([
      {path: '/games', gameCount: 2},
      {path: '/empty', gameCount: 0},
    ]);
  });

  it('takes the folder and its games out of the library', () => {
    const removedFolderId = addFolderWithGames('/games', 'Celeste');
    addFolderWithGames('/more-games', 'Hollow Knight');

    expect(removeLibraryFolder({libraryFolders, events}, removedFolderId)).toEqual({
      ok: true,
      value: undefined,
    });
    expect(libraryFolders.list().map(folder => folder.path)).toEqual(['/more-games']);
    expect(games.list().map(game => game.name)).toEqual(['Hollow Knight']);
    expect(libraryChanged).toHaveBeenCalledOnce();
  });

  it('reports a folder that is not in the library', () => {
    expect(removeLibraryFolder({libraryFolders, events}, 99)).toEqual({
      ok: false,
      error: {code: 'unknownLibraryFolder'},
    });
    expect(libraryChanged).not.toHaveBeenCalled();
  });
});
