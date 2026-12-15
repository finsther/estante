import {join} from 'node:path';
import {beforeEach, describe, expect, it, vi} from 'vitest';
import {success} from '../../shared/result';
import {openDatabase} from '../infrastructure/database/open-database';
import {SqliteGameRepository} from '../infrastructure/database/sqlite-game-repository';
import {SqliteLibraryFolderRepository} from '../infrastructure/database/sqlite-library-folder-repository';
import type {GameLauncher} from '../ports/game-launcher';
import {launchGame} from './launch-game';

const addedAt = new Date('2026-12-15T10:00:00Z');

let games: SqliteGameRepository;
let launch: GameLauncher['launch'];
let launcher: GameLauncher;

describe('launchGame', () => {
  beforeEach(async () => {
    const database = await openDatabase({
      databasePath: ':memory:',
      backupPath: ':memory:',
      migrationsFolder: join(import.meta.dirname, '../infrastructure/database/migrations'),
    });
    const libraryFolder = new SqliteLibraryFolderRepository(database).add('/games', addedAt);
    games = new SqliteGameRepository(database);
    games.addLocalGames([
      {
        libraryFolderId: libraryFolder.id,
        gameFolderPath: '/games/Celeste',
        executablePath: '/games/Celeste/Celeste.exe',
        addedAt,
      },
    ]);
    launch = vi.fn(() => Promise.resolve(success(undefined)));
    launcher = {launch};
  });

  it('launches the executable of the game from its folder', async () => {
    const [celeste] = games.list();

    await expect(launchGame({games, launcher}, celeste?.id ?? 0)).resolves.toEqual({
      ok: true,
      value: undefined,
    });
    expect(launch).toHaveBeenCalledWith({
      executablePath: '/games/Celeste/Celeste.exe',
      gameFolderPath: '/games/Celeste',
    });
  });

  it('rejects a game that is not in the library', async () => {
    await expect(launchGame({games, launcher}, 404)).resolves.toEqual({
      ok: false,
      error: {code: 'unknownGame'},
    });
    expect(launch).not.toHaveBeenCalled();
  });
});
