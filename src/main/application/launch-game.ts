import {failure, type Result} from '../../shared/result';
import type {GameLauncher} from '../ports/game-launcher';
import type {GameRepository} from '../ports/game-repository';
import type {PlaytimeTracker} from './playtime-tracker';

export interface LaunchGameDependencies {
  readonly games: GameRepository;
  readonly launcher: GameLauncher;
  // Undefined where Estante cannot read running processes, which today is anywhere but Windows.
  readonly playtime: Pick<PlaytimeTracker, 'watch' | 'runningGameIds'> | undefined;
}

export async function launchGame(
  {games, launcher, playtime}: LaunchGameDependencies,
  gameId: number,
): Promise<Result<undefined, 'unknownGame' | 'alreadyRunning' | 'launchFailed'>> {
  const launchDetails = games.findLaunchDetails(gameId);
  if (launchDetails === undefined) {
    return failure('unknownGame');
  }
  // A second copy of a running game usually refuses to start or fights the first one over its saves.
  if (playtime?.runningGameIds().includes(gameId) === true) {
    return failure('alreadyRunning');
  }
  if (launchDetails.store !== 'local') {
    return failure('launchFailed');
  }
  const result = await launcher.launch(launchDetails);
  if (result.ok) {
    playtime?.watch(gameId, launchDetails);
  }
  return result;
}
