import {win32} from 'node:path';
import type {GameStore} from '../../shared/model/game';
import {isDriveRoot} from '../domain/windows-path';
import type {Clock} from '../ports/clock';
import type {GameLaunchDetails} from '../ports/game-launcher';
import type {PlaySessionRepository} from '../ports/play-session-repository';
import type {ProcessSnapshot, RunningProcess} from '../ports/process-snapshot';
import type {IsSharedFolder} from './shared-folders';

export const PROCESS_CHECK_INTERVAL_IN_MILLISECONDS = 5000;
// A game that restarts itself, or a launcher handing over to the game, keeps the same session.
export const SESSION_GRACE_IN_MILLISECONDS = 30_000;
// Launchers can take a while to start the game, but one that never does is not playtime.
// A store may first open itself, update the game or ask something, all of which can take minutes.
export const STARTUP_WINDOWS_IN_MILLISECONDS: Record<GameStore, number> = {
  local: 120_000,
  steam: 30 * 60_000,
  epic: 30 * 60_000,
  gog: 30 * 60_000,
};
export const SESSION_SAVE_INTERVAL_IN_MILLISECONDS = 60_000;
// Checks are seconds apart, so a longer silence means the computer slept or its clock was changed.
export const LONGEST_SILENCE_IN_MILLISECONDS = 60_000;

export interface PlaytimeEvents {
  runningGamesChanged(runningGameIds: number[]): void;
}

export interface PlaytimeTrackerDependencies {
  readonly processes: ProcessSnapshot;
  readonly sessions: PlaySessionRepository;
  readonly events: PlaytimeEvents;
  readonly clock: Clock;
  readonly isSharedFolder: IsSharedFolder;
  // A failed check leaves every session as it was; the next one tries again.
  readonly checkFailed: (error: unknown) => void;
}

interface PlaySession {
  readonly id: number;
  lastSeenAt: Date;
  lastSavedAt: Date;
  // The time since the game was last seen was not played, so the session ends there.
  isInterrupted: boolean;
}

interface WatchedGame {
  readonly gameId: number;
  readonly store: GameStore;
  launchedAt: Date;
  readonly isGameProcess: (process: RunningProcess) => boolean;
  // Undefined until the game is seen running.
  session?: PlaySession;
}

// Steam's programs live outside the folders of its games, and these run beside any of them.
const STEAM_PROCESS_NAMES = new Set([
  'steam.exe',
  'steamservice.exe',
  'steamwebhelper.exe',
  'gameoverlayui.exe',
  'gameoverlayui64.exe',
]);
// Steam runs the installers a game brings here before its first start, which is not playing yet.
const INSTALLERS_FOLDER = '\\_commonredist\\';

// Paths on Windows compare without regard to case.
function comparablePath(path: string): string {
  return win32.normalize(path).toLowerCase();
}

// A game may start with an executable chosen outside its folder, and then what is next to it belongs to the game too.
function foldersOf(launchDetails: GameLaunchDetails, isSharedFolder: IsSharedFolder): string[] {
  const {gameFolderPath} = launchDetails;
  if (launchDetails.store !== 'local') {
    return isDriveRoot(gameFolderPath) ? [] : [gameFolderPath];
  }
  return [gameFolderPath, win32.dirname(launchDetails.executablePath)].filter(
    folderPath => !isSharedFolder(folderPath),
  );
}

/*
 * A process belongs to the game when its executable lives in the game's folder. Following the launched process's
 * children instead would count programs a game starts and leaves open, such as Steam, as playtime forever.
 */
export function gameProcessMatcher(
  launchDetails: GameLaunchDetails,
  isSharedFolder: IsSharedFolder,
): (process: RunningProcess) => boolean {
  // Estante does not know which executable a store starts, so only the folder tells its games.
  const gameExecutable =
    launchDetails.store === 'local' ? comparablePath(launchDetails.executablePath) : undefined;
  const gameExecutableName =
    gameExecutable === undefined ? undefined : win32.basename(gameExecutable);
  const folderPrefixes = foldersOf(launchDetails, isSharedFolder).map(folderPath =>
    comparablePath(folderPath).replace(/\\?$/, '\\'),
  );
  return ({executableName, executablePath: processExecutablePath}) => {
    if (processExecutablePath === undefined) {
      return executableName.toLowerCase() === gameExecutableName;
    }
    const processExecutable = comparablePath(processExecutablePath);
    if (processExecutable === gameExecutable) {
      return true;
    }
    return (
      folderPrefixes.some(folderPrefix => processExecutable.startsWith(folderPrefix)) &&
      !STEAM_PROCESS_NAMES.has(win32.basename(processExecutable)) &&
      !processExecutable.includes(INSTALLERS_FOLDER)
    );
  };
}

export class PlaytimeTracker {
  private readonly watchedGames = new Map<number, WatchedGame>();
  private checkTimer: NodeJS.Timeout | undefined;
  private lastClockReading: Date | undefined;

  constructor(private readonly dependencies: PlaytimeTrackerDependencies) {}

  watch(gameId: number, launchDetails: GameLaunchDetails): void {
    // Opening a game again while it has not started yet waits for it from now.
    if (this.watchedGames.get(gameId)?.session !== undefined) {
      return;
    }
    this.watchedGames.set(gameId, {
      gameId,
      store: launchDetails.store,
      launchedAt: this.readClock(),
      isGameProcess: gameProcessMatcher(launchDetails, this.dependencies.isSharedFolder),
    });
    this.checkTimer ??= setInterval(() => {
      try {
        this.check();
      } catch (error) {
        this.dependencies.checkFailed(error);
      }
    }, PROCESS_CHECK_INTERVAL_IN_MILLISECONDS);
  }

  // Looks at the processes too, because a game opened a moment ago has not been through a check yet.
  isRunning(gameId: number): boolean {
    const watchedGame = this.watchedGames.get(gameId);
    if (watchedGame === undefined || watchedGame.session !== undefined) {
      return watchedGame !== undefined;
    }
    try {
      return this.dependencies.processes.list().some(watchedGame.isGameProcess);
    } catch (error) {
      this.dependencies.checkFailed(error);
      return false;
    }
  }

  runningGameIds(): number[] {
    return [...this.watchedGames.values()]
      .filter(watchedGame => watchedGame.session !== undefined)
      .map(watchedGame => watchedGame.gameId);
  }

  check(): void {
    const {processes, sessions} = this.dependencies;
    const now = this.readClock();
    const runningProcesses = processes.list();
    let runningGamesChanged = false;
    for (const watchedGame of this.watchedGames.values()) {
      const {session} = watchedGame;
      const isRunning = runningProcesses.some(watchedGame.isGameProcess);
      if (isRunning && (session === undefined || session.isInterrupted)) {
        if (session !== undefined) {
          sessions.extend(session.id, session.lastSeenAt);
        }
        // What a store does before the game opens, such as updating it, is not playing.
        const startedAt =
          session === undefined && watchedGame.store === 'local' ? watchedGame.launchedAt : now;
        const id = sessions.start(watchedGame.gameId, startedAt, now);
        watchedGame.session = {id, lastSeenAt: now, lastSavedAt: now, isInterrupted: false};
        runningGamesChanged = true;
      } else if (isRunning && session !== undefined) {
        session.lastSeenAt = now;
        if (
          now.getTime() - session.lastSavedAt.getTime() >=
          SESSION_SAVE_INTERVAL_IN_MILLISECONDS
        ) {
          sessions.extend(session.id, now);
          session.lastSavedAt = now;
        }
      } else if (session !== undefined) {
        if (
          session.isInterrupted ||
          now.getTime() - session.lastSeenAt.getTime() >= SESSION_GRACE_IN_MILLISECONDS
        ) {
          sessions.extend(session.id, session.lastSeenAt);
          this.watchedGames.delete(watchedGame.gameId);
          runningGamesChanged = true;
        }
      } else if (
        now.getTime() - watchedGame.launchedAt.getTime() >=
        STARTUP_WINDOWS_IN_MILLISECONDS[watchedGame.store]
      ) {
        this.watchedGames.delete(watchedGame.gameId);
      }
    }
    if (this.watchedGames.size === 0) {
      this.stopChecking();
    }
    if (runningGamesChanged) {
      this.dependencies.events.runningGamesChanged(this.runningGameIds());
    }
  }

  // Closing Estante ends every session at the last moment its game was seen.
  stop(): void {
    for (const {session} of this.watchedGames.values()) {
      if (session !== undefined) {
        this.dependencies.sessions.extend(session.id, session.lastSeenAt);
      }
    }
    this.watchedGames.clear();
    this.stopChecking();
  }

  private readClock(): Date {
    const now = this.dependencies.clock();
    const silence = now.getTime() - (this.lastClockReading ?? now).getTime();
    if (silence < 0 || silence > LONGEST_SILENCE_IN_MILLISECONDS) {
      for (const watchedGame of this.watchedGames.values()) {
        if (watchedGame.session === undefined) {
          watchedGame.launchedAt = now;
        } else {
          watchedGame.session.isInterrupted = true;
        }
      }
    }
    this.lastClockReading = now;
    return now;
  }

  private stopChecking(): void {
    clearInterval(this.checkTimer);
    this.checkTimer = undefined;
  }
}
