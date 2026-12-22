import {failure, type Result} from '../../shared/result';
import type {GameLaunchDetails, GameLaunchers} from '../ports/game-launcher';
import type {GameRepository} from '../ports/game-repository';
import type {PlaytimeTracker} from './playtime-tracker';

export interface LaunchGameDependencies {
  readonly games: GameRepository;
  readonly launchers: GameLaunchers;
  // Undefined where Estante cannot read running processes, which today is anywhere but Windows.
  readonly playtime: Pick<PlaytimeTracker, 'watch' | 'runningGameIds'> | undefined;
}

function launchFromItsStore(
  launchers: GameLaunchers,
  launchDetails: GameLaunchDetails,
): Promise<Result<undefined, 'launchFailed'>> {
  switch (launchDetails.store) {
    case 'local':
      return launchers.local.launch(launchDetails);
    case 'steam':
      return launchers.steam.launch(launchDetails);
  }
}

export async function launchGame(
  {games, launchers, playtime}: LaunchGameDependencies,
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
  const result = await launchFromItsStore(launchers, launchDetails);
  if (result.ok) {
    playtime?.watch(gameId, launchDetails);
  }
  return result;
}
