import {join} from 'node:path';
import {beforeEach, describe, expect, it, vi} from 'vitest';
import {failure, success} from '../../shared/result';
import {openDatabase} from '../infrastructure/database/open-database';
import {SqliteGameRepository} from '../infrastructure/database/sqlite-game-repository';
import {SqliteLibraryFolderRepository} from '../infrastructure/database/sqlite-library-folder-repository';
import type {GameLaunchers} from '../ports/game-launcher';
import {createLaunchGame} from './launch-game';
import type {PlaytimeTracker} from './playtime-tracker';

const addedAt = new Date('2026-12-15T10:00:00Z');

let games: SqliteGameRepository;
let launch: GameLaunchers['local']['launch'];
let launchers: GameLaunchers;
const launchInSteam = vi.fn<GameLaunchers['steam']['launch']>(() =>
  Promise.resolve(success(undefined)),
);
const unusedLauncher: GameLaunchers['epic'] = {launch: () => Promise.resolve(success(undefined))};
const watch = vi.fn<PlaytimeTracker['watch']>();
let runningGameIds: number[];
const playtime = {watch, isRunning: (gameId: number) => runningGameIds.includes(gameId)};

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
    launchers = {
      local: {launch},
      steam: {launch: launchInSteam},
      epic: unusedLauncher,
      gog: unusedLauncher,
    };
    launchInSteam.mockClear();
    watch.mockClear();
    runningGameIds = [];
  });

  it('launches the executable of the game from its folder', async () => {
    const [celeste] = games.list();

    await expect(createLaunchGame({games, launchers, playtime})(celeste?.id ?? 0)).resolves.toEqual(
      {
        ok: true,
        value: undefined,
      },
    );
    expect(launch).toHaveBeenCalledWith({
      store: 'local',
      executablePath: '/games/Celeste/Celeste.exe',
      launchArguments: '',
      gameFolderPath: '/games/Celeste',
    });
    expect(watch).toHaveBeenCalledWith(celeste?.id, {
      store: 'local',
      executablePath: '/games/Celeste/Celeste.exe',
      launchArguments: '',
      gameFolderPath: '/games/Celeste',
    });
  });

  it('launches the game with the parameters the user wrote', async () => {
    const gameId = games.list()[0]?.id ?? 0;
    const launchArguments = String.raw`-profile "D:\Mis juegos\Celeste\perfil" -windowed`;
    games.changeLaunchArguments(gameId, launchArguments);

    await createLaunchGame({games, launchers, playtime})(gameId);

    expect(launch).toHaveBeenCalledWith(expect.objectContaining({launchArguments}));
  });

  it('opens a Steam game through Steam and follows its playtime', async () => {
    const hades = {
      storeGameId: '1145360',
      name: 'Hades',
      gameFolderPath: 'D:\\SteamLibrary\\steamapps\\common\\Hades',
    };
    games.saveStoreGames({
      store: 'steam',
      newGames: [hades],
      updatedGames: [],
      uninstalledGameIds: [],
      addedAt,
    });
    const gameId = games.list().find(game => game.store === 'steam')?.id ?? 0;
    const launchDetails = {
      store: 'steam',
      storeGameId: '1145360',
      gameFolderPath: hades.gameFolderPath,
    };

    await createLaunchGame({games, launchers, playtime})(gameId);

    expect(launchInSteam).toHaveBeenCalledWith(launchDetails);
    expect(watch).toHaveBeenCalledWith(gameId, launchDetails);
    expect(launch).not.toHaveBeenCalled();
  });

  it('follows no playtime when the game could not be opened', async () => {
    const [celeste] = games.list();
    launch = vi.fn(() => Promise.resolve(failure('launchFailed')));
    launchers = {
      local: {launch},
      steam: {launch: launchInSteam},
      epic: unusedLauncher,
      gog: unusedLauncher,
    };

    await createLaunchGame({games, launchers, playtime})(celeste?.id ?? 0);

    expect(watch).not.toHaveBeenCalled();
  });

  it('does not open a second copy of a game that is running', async () => {
    const [celeste] = games.list();
    runningGameIds = [celeste?.id ?? 0];

    await expect(createLaunchGame({games, launchers, playtime})(celeste?.id ?? 0)).resolves.toEqual(
      {
        ok: false,
        error: {code: 'alreadyRunning'},
      },
    );
    expect(launch).not.toHaveBeenCalled();
  });

  it('opens a game once when it is asked twice at once', async () => {
    const gameId = games.list()[0]?.id ?? 0;
    const launchGame = createLaunchGame({games, launchers, playtime});

    await Promise.all([launchGame(gameId), launchGame(gameId)]);
    expect(launch).toHaveBeenCalledOnce();

    await launchGame(gameId);
    expect(launch).toHaveBeenCalledTimes(2);
  });

  it('rejects a game that is not in the library', async () => {
    await expect(createLaunchGame({games, launchers, playtime})(404)).resolves.toEqual({
      ok: false,
      error: {code: 'unknownGame'},
    });
    expect(launch).not.toHaveBeenCalled();
  });
});
