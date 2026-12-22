import {join} from 'node:path';
import {beforeEach, describe, expect, it, vi} from 'vitest';
import {failure, success} from '../../shared/result';
import {openDatabase} from '../infrastructure/database/open-database';
import {SqliteGameRepository} from '../infrastructure/database/sqlite-game-repository';
import {SqliteLibraryFolderRepository} from '../infrastructure/database/sqlite-library-folder-repository';
import type {GameLauncher} from '../ports/game-launcher';
import {launchGame} from './launch-game';
import type {PlaytimeTracker} from './playtime-tracker';

const addedAt = new Date('2026-12-15T10:00:00Z');

let games: SqliteGameRepository;
let launch: GameLauncher['launch'];
let launcher: GameLauncher;
const watch = vi.fn<PlaytimeTracker['watch']>();
let runningGameIds: number[];
const playtime = {watch, runningGameIds: () => runningGameIds};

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
    watch.mockClear();
    runningGameIds = [];
  });

  it('launches the executable of the game from its folder', async () => {
    const [celeste] = games.list();

    await expect(launchGame({games, launcher, playtime}, celeste?.id ?? 0)).resolves.toEqual({
      ok: true,
      value: undefined,
    });
    expect(launch).toHaveBeenCalledWith({
      store: 'local',
      executablePath: '/games/Celeste/Celeste.exe',
      gameFolderPath: '/games/Celeste',
    });
    expect(watch).toHaveBeenCalledWith(celeste?.id, {
      store: 'local',
      executablePath: '/games/Celeste/Celeste.exe',
      gameFolderPath: '/games/Celeste',
    });
  });

  it('follows no playtime when the game could not be opened', async () => {
    const [celeste] = games.list();
    launch = vi.fn(() => Promise.resolve(failure('launchFailed')));
    launcher = {launch};

    await launchGame({games, launcher, playtime}, celeste?.id ?? 0);

    expect(watch).not.toHaveBeenCalled();
  });

  it('does not open a second copy of a game that is running', async () => {
    const [celeste] = games.list();
    runningGameIds = [celeste?.id ?? 0];

    await expect(launchGame({games, launcher, playtime}, celeste?.id ?? 0)).resolves.toEqual({
      ok: false,
      error: {code: 'alreadyRunning'},
    });
    expect(launch).not.toHaveBeenCalled();
  });

  it('rejects a game that is not in the library', async () => {
    await expect(launchGame({games, launcher, playtime}, 404)).resolves.toEqual({
      ok: false,
      error: {code: 'unknownGame'},
    });
    expect(launch).not.toHaveBeenCalled();
  });
});
