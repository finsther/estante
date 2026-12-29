import {failure, type Result} from '../../shared/result';
import type {GameLaunchDetails, GameLaunchers} from '../ports/game-launcher';
import type {GameRepository} from '../ports/game-repository';
import type {PlaytimeTracker} from './playtime-tracker';

export interface LaunchGameDependencies {
  readonly games: GameRepository;
  readonly launchers: GameLaunchers;
  // Undefined where Estante cannot read running processes, which today is anywhere but Windows.
  readonly playtime: Pick<PlaytimeTracker, 'watch' | 'isRunning'> | undefined;
}

export type LaunchGame = (
  gameId: number,
) => Promise<Result<undefined, 'unknownGame' | 'alreadyRunning' | 'launchFailed'>>;

// Asking again while a game is being opened answers with that same launch.
export function createLaunchGame(dependencies: LaunchGameDependencies): LaunchGame {
  const runningLaunches = new Map<number, ReturnType<LaunchGame>>();

  return gameId => {
    const runningLaunch = runningLaunches.get(gameId);
    if (runningLaunch !== undefined) {
      return runningLaunch;
    }
    const launch = launchGame(dependencies, gameId).finally(() => {
      runningLaunches.delete(gameId);
    });
    runningLaunches.set(gameId, launch);
    return launch;
  };
}

function launchFromItsStore(
  launchers: GameLaunchers,
  launchDetails: GameLaunchDetails,
): Promise<Result<undefined, 'launchFailed'>> {
  return launchDetails.store === 'local'
    ? launchers.local.launch(launchDetails)
    : launchers[launchDetails.store].launch(launchDetails);
}

async function launchGame(
  {games, launchers, playtime}: LaunchGameDependencies,
  gameId: number,
): ReturnType<LaunchGame> {
  const launchDetails = games.findLaunchDetails(gameId);
  if (launchDetails === undefined) {
    return failure('unknownGame');
  }
  // A second copy of a running game usually refuses to start or fights the first one over its saves.
  if (playtime?.isRunning(gameId) === true) {
    return failure('alreadyRunning');
  }
  const result = await launchFromItsStore(launchers, launchDetails);
  if (result.ok) {
    playtime?.watch(gameId, launchDetails);
  }
  return result;
}
