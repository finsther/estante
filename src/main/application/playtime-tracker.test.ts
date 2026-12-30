import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import type {RunningProcess} from '../ports/process-snapshot';
import {createInMemoryLibrary} from '../testing/in-memory-library';
import {
  gameProcessMatcher,
  PlaytimeTracker,
  PROCESS_CHECK_INTERVAL_IN_MILLISECONDS,
  SESSION_GRACE_IN_MILLISECONDS,
  STARTUP_WINDOWS_IN_MILLISECONDS,
} from './playtime-tracker';

const MINUTE = 60_000;
const launchedAt = new Date('2026-12-21T20:00:00Z');
const hades = {
  store: 'local',
  executablePath: 'D:\\Juegos\\Hades\\Hades.exe',
  launchArguments: '',
  gameFolderPath: 'D:\\Juegos\\Hades',
} as const;
const hadesInSteam = {
  store: 'steam',
  storeGameId: '1145360',
  gameFolderPath: 'D:\\Juegos\\Hades',
} as const;

function process(executablePath: string): RunningProcess {
  return {executableName: executablePath.split('\\').at(-1) ?? '', executablePath};
}

const explorer = process('C:\\Windows\\explorer.exe');
const hadesGame = process('D:\\Juegos\\Hades\\x64\\Hades.exe');

let runningProcesses: RunningProcess[];
let library: Awaited<ReturnType<typeof createInMemoryLibrary>>;
let tracker: PlaytimeTracker;
let hadesId: number;
const runningGamesChanged = vi.fn<(runningGameIds: number[]) => void>();
const checkFailed = vi.fn<(error: unknown) => void>();

function playtimeOfHades() {
  return library.games.list().find(game => game.id === hadesId)?.playtime;
}

function playFor(milliseconds: number): void {
  runningProcesses = [explorer, hadesGame];
  vi.advanceTimersByTime(milliseconds);
}

function closeGameFor(milliseconds: number): void {
  runningProcesses = [explorer];
  vi.advanceTimersByTime(milliseconds);
}

describe('PlaytimeTracker', () => {
  beforeEach(async () => {
    vi.useFakeTimers({now: launchedAt});
    library = await createInMemoryLibrary();
    hadesId = library.games.addLocalGame({libraryFolderId: null, ...hades, addedAt: launchedAt});
    runningProcesses = [explorer];
    runningGamesChanged.mockClear();
    tracker = new PlaytimeTracker({
      processes: {list: () => runningProcesses},
      sessions: library.sessions,
      events: {runningGamesChanged},
      clock: () => new Date(),
      isSharedFolder: () => false,
      checkFailed,
    });
  });

  afterEach(() => {
    tracker.stop();
    vi.useRealTimers();
  });

  it('records a session from the launch until the game was last seen', () => {
    tracker.watch(hadesId, hades);

    playFor(30 * MINUTE);
    closeGameFor(SESSION_GRACE_IN_MILLISECONDS);

    expect(playtimeOfHades()).toEqual({
      totalMilliseconds: 30 * MINUTE,
      sessionCount: 1,
      lastPlayedAt: new Date(launchedAt.getTime() + 30 * MINUTE),
      lastSessionMilliseconds: 30 * MINUTE,
    });
  });

  it('says when the game starts and when it ends', () => {
    tracker.watch(hadesId, hades);

    playFor(PROCESS_CHECK_INTERVAL_IN_MILLISECONDS);
    expect(runningGamesChanged).toHaveBeenLastCalledWith([hadesId]);
    expect(tracker.runningGameIds()).toEqual([hadesId]);

    closeGameFor(SESSION_GRACE_IN_MILLISECONDS);
    expect(runningGamesChanged).toHaveBeenLastCalledWith([]);
    expect(runningGamesChanged).toHaveBeenCalledTimes(2);
  });

  it('keeps one session when the game is gone for less than the grace period', () => {
    tracker.watch(hadesId, hades);

    playFor(10 * MINUTE);
    closeGameFor(SESSION_GRACE_IN_MILLISECONDS - PROCESS_CHECK_INTERVAL_IN_MILLISECONDS);
    playFor(10 * MINUTE);
    closeGameFor(SESSION_GRACE_IN_MILLISECONDS);

    expect(playtimeOfHades()?.sessionCount).toBe(1);
  });

  it('keeps counting after the launcher hands over to a game elsewhere in its folder', () => {
    tracker.watch(hadesId, hades);
    runningProcesses = [process('D:\\Juegos\\Hades\\Hades.exe')];
    vi.advanceTimersByTime(PROCESS_CHECK_INTERVAL_IN_MILLISECONDS);

    playFor(MINUTE);
    closeGameFor(SESSION_GRACE_IN_MILLISECONDS);

    expect(playtimeOfHades()?.totalMilliseconds).toBe(
      MINUTE + PROCESS_CHECK_INTERVAL_IN_MILLISECONDS,
    );
  });

  it('does not count programs outside the game folder that the game left open', () => {
    tracker.watch(hadesId, hades);

    playFor(MINUTE);
    runningProcesses = [explorer, process('C:\\Program Files (x86)\\Steam\\steam.exe')];
    vi.advanceTimersByTime(10 * MINUTE);

    expect(tracker.runningGameIds()).toEqual([]);
    expect(playtimeOfHades()?.totalMilliseconds).toBe(MINUTE);
  });

  it('stops waiting for a game that never starts', () => {
    tracker.watch(hadesId, hades);

    closeGameFor(STARTUP_WINDOWS_IN_MILLISECONDS.local);
    playFor(MINUTE);

    expect(playtimeOfHades()?.sessionCount).toBe(0);
    expect(runningGamesChanged).not.toHaveBeenCalled();
  });

  it('waits while Steam updates the game and counts only from when it opens', () => {
    tracker.watch(hadesId, hadesInSteam);

    closeGameFor(20 * MINUTE);
    playFor(10 * MINUTE);
    closeGameFor(SESSION_GRACE_IN_MILLISECONDS);

    expect(playtimeOfHades()).toMatchObject({
      totalMilliseconds: 10 * MINUTE - PROCESS_CHECK_INTERVAL_IN_MILLISECONDS,
      sessionCount: 1,
    });
  });

  it('waits again from the last time the game was opened', () => {
    tracker.watch(hadesId, hadesInSteam);
    closeGameFor(STARTUP_WINDOWS_IN_MILLISECONDS.steam - MINUTE);

    tracker.watch(hadesId, hadesInSteam);
    closeGameFor(10 * MINUTE);
    playFor(MINUTE);

    expect(tracker.runningGameIds()).toEqual([hadesId]);
  });

  it('gives up on a Steam game that never opens', () => {
    tracker.watch(hadesId, hadesInSteam);

    closeGameFor(STARTUP_WINDOWS_IN_MILLISECONDS.steam);
    playFor(MINUTE);

    expect(playtimeOfHades()?.sessionCount).toBe(0);
  });

  it('saves the session every minute so a crash loses at most a minute', () => {
    tracker.watch(hadesId, hades);

    playFor(10 * MINUTE + PROCESS_CHECK_INTERVAL_IN_MILLISECONDS);

    expect(playtimeOfHades()?.totalMilliseconds).toBeGreaterThanOrEqual(9 * MINUTE);
  });

  it('ends the session at the last moment the game was seen when Estante closes', () => {
    tracker.watch(hadesId, hades);
    playFor(5 * MINUTE + 30_000);

    tracker.stop();

    expect(playtimeOfHades()?.totalMilliseconds).toBe(5 * MINUTE + 30_000);
  });

  it('keeps the session when Windows cannot list the processes for a while', () => {
    tracker.watch(hadesId, hades);
    playFor(MINUTE);
    const failure = new Error('Windows did not list the running processes');
    runningProcesses = new Proxy([], {
      get: () => {
        throw failure;
      },
    });

    vi.advanceTimersByTime(10 * MINUTE);
    expect(checkFailed).toHaveBeenCalledWith(failure);
    expect(tracker.runningGameIds()).toEqual([hadesId]);

    playFor(MINUTE);
    closeGameFor(SESSION_GRACE_IN_MILLISECONDS);
    expect(playtimeOfHades()?.sessionCount).toBe(1);
  });

  it('does not count the hours the computer slept', () => {
    tracker.watch(hadesId, hades);
    playFor(10 * MINUTE);
    vi.setSystemTime(Date.now() + 8 * 60 * MINUTE);

    playFor(5 * MINUTE + PROCESS_CHECK_INTERVAL_IN_MILLISECONDS);
    expect(tracker.runningGameIds()).toEqual([hadesId]);
    closeGameFor(SESSION_GRACE_IN_MILLISECONDS);

    expect(playtimeOfHades()).toMatchObject({totalMilliseconds: 15 * MINUTE, sessionCount: 2});
  });

  it('ends the session where the game was last seen when it is gone after sleeping', () => {
    tracker.watch(hadesId, hades);
    playFor(10 * MINUTE);
    vi.setSystemTime(Date.now() + 8 * 60 * MINUTE);

    closeGameFor(PROCESS_CHECK_INTERVAL_IN_MILLISECONDS);

    expect(tracker.runningGameIds()).toEqual([]);
    expect(playtimeOfHades()?.totalMilliseconds).toBe(10 * MINUTE);
  });

  it('does not count the sleep of a computer where the game had not been seen yet', () => {
    tracker.watch(hadesId, hades);
    vi.setSystemTime(Date.now() + 8 * 60 * MINUTE);

    playFor(5 * MINUTE + PROCESS_CHECK_INTERVAL_IN_MILLISECONDS);
    closeGameFor(SESSION_GRACE_IN_MILLISECONDS);

    expect(playtimeOfHades()?.totalMilliseconds).toBe(5 * MINUTE);
  });

  it.each([
    {moment: 'during a session', playedFirst: 10 * MINUTE},
    {moment: 'before the game is seen', playedFirst: 0},
  ])('never saves a session backwards when the clock is set back $moment', ({playedFirst}) => {
    tracker.watch(hadesId, hades);
    playFor(playedFirst);
    vi.setSystemTime(Date.now() - 60 * MINUTE);

    playFor(5 * MINUTE + PROCESS_CHECK_INTERVAL_IN_MILLISECONDS);
    closeGameFor(SESSION_GRACE_IN_MILLISECONDS);

    expect(playtimeOfHades()?.totalMilliseconds).toBe(playedFirst + 5 * MINUTE);
    expect(library.sessions.list().every(({startedAt, endedAt}) => endedAt >= startedAt)).toBe(
      true,
    );
  });

  it('leaves out a session an earlier version saved backwards', () => {
    library.sessions.start(hadesId, launchedAt, new Date(launchedAt.getTime() - MINUTE));

    expect(playtimeOfHades()?.totalMilliseconds).toBe(0);
    expect(library.sessions.list()).toEqual([]);
  });

  it('knows a game is running before its first check', () => {
    expect(tracker.isRunning(hadesId)).toBe(false);
    tracker.watch(hadesId, hades);
    expect(tracker.isRunning(hadesId)).toBe(false);

    runningProcesses = [explorer, hadesGame];

    expect(tracker.isRunning(hadesId)).toBe(true);
  });

  it('adds up every session and remembers the length of the last one', () => {
    tracker.watch(hadesId, hades);
    playFor(20 * MINUTE);
    closeGameFor(SESSION_GRACE_IN_MILLISECONDS);
    vi.advanceTimersByTime(60 * MINUTE);

    tracker.watch(hadesId, hades);
    playFor(5 * MINUTE);
    closeGameFor(SESSION_GRACE_IN_MILLISECONDS);

    expect(playtimeOfHades()).toMatchObject({
      totalMilliseconds: 25 * MINUTE,
      sessionCount: 2,
      lastSessionMilliseconds: 5 * MINUTE,
    });
  });
});

const ownFolder = (): boolean => false;

describe('gameProcessMatcher', () => {
  it('compares paths without regard to case', () => {
    expect(gameProcessMatcher(hades, ownFolder)(process('d:\\JUEGOS\\hades\\HADES.EXE'))).toBe(
      true,
    );
  });

  it('does not take a folder that only starts with the same name', () => {
    expect(gameProcessMatcher(hades, ownFolder)(process('D:\\Juegos\\Hades II\\Hades2.exe'))).toBe(
      false,
    );
  });

  it('falls back to the executable name when Windows hides the path', () => {
    const isHades = gameProcessMatcher(hades, ownFolder);

    expect(isHades({executableName: 'Hades.exe', executablePath: undefined})).toBe(true);
    expect(isHades({executableName: 'Steam.exe', executablePath: undefined})).toBe(false);
  });

  it('counts only the executable of a game kept at the root of a drive', () => {
    const isRootGame = gameProcessMatcher(
      {
        store: 'local',
        executablePath: 'E:\\Juego.exe',
        launchArguments: '',
        gameFolderPath: 'E:\\',
      },
      folderPath => folderPath === 'E:\\',
    );

    expect(isRootGame(process('E:\\Juego.exe'))).toBe(true);
    expect(isRootGame(process('E:\\Otro\\Programa.exe'))).toBe(false);
  });

  it('counts what is next to an executable chosen outside the folder of the game', () => {
    const isLauncherGame = gameProcessMatcher(
      {...hades, executablePath: 'E:\\Recomp\\Launcher.exe'},
      ownFolder,
    );

    expect(isLauncherGame(process('E:\\Recomp\\Launcher.exe'))).toBe(true);
    expect(isLauncherGame(process('E:\\Recomp\\game\\Hades.exe'))).toBe(true);
    expect(isLauncherGame(hadesGame)).toBe(true);
    expect(isLauncherGame(process('E:\\Otro\\Programa.exe'))).toBe(false);
  });

  it('counts only the executable of a game in a folder it shares', () => {
    const downloads = 'C:\\Users\\Ana\\Downloads';
    const isLooseGame = gameProcessMatcher(
      {
        store: 'local',
        executablePath: `${downloads}\\Celeste.exe`,
        launchArguments: '',
        gameFolderPath: downloads,
      },
      folderPath => folderPath === downloads,
    );

    expect(isLooseGame(process(`${downloads}\\Celeste.exe`))).toBe(true);
    expect(isLooseGame(process(`${downloads}\\Instalador.exe`))).toBe(false);
  });

  it("never counts Steam's own programs or the installers a game brings", () => {
    const isSteamGame = gameProcessMatcher(
      {
        store: 'steam',
        storeGameId: '1145360',
        gameFolderPath: 'C:\\Program Files (x86)\\Steam\\steamapps\\common\\Hades',
      },
      ownFolder,
    );
    const steamFolder = 'C:\\Program Files (x86)\\Steam';
    const gameFolder = `${steamFolder}\\steamapps\\common\\Hades`;

    expect(isSteamGame(process(`${gameFolder}\\x64\\Hades.exe`))).toBe(true);
    for (const otherProgram of [
      `${steamFolder}\\steam.exe`,
      `${steamFolder}\\GameOverlayUI.exe`,
      `${steamFolder}\\bin\\cef\\cef.win7x64\\steamwebhelper.exe`,
      `${steamFolder}\\steamapps\\common\\Hades II\\Hades2.exe`,
      `${gameFolder}\\steamwebhelper.exe`,
      `${gameFolder}\\_CommonRedist\\vcredist\\2019\\VC_redist.x64.exe`,
    ]) {
      expect(isSteamGame(process(otherProgram))).toBe(false);
    }
    expect(isSteamGame({executableName: 'steam.exe', executablePath: undefined})).toBe(false);
  });
});
