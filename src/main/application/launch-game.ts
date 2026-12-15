import {failure, type Result} from '../../shared/result';
import type {GameLauncher} from '../ports/game-launcher';
import type {GameRepository} from '../ports/game-repository';

export interface LaunchGameDependencies {
  readonly games: GameRepository;
  readonly launcher: GameLauncher;
}

export async function launchGame(
  {games, launcher}: LaunchGameDependencies,
  gameId: number,
): Promise<Result<undefined, 'unknownGame' | 'launchFailed'>> {
  const launchDetails = games.findLaunchDetails(gameId);
  if (launchDetails === undefined) {
    return failure('unknownGame');
  }
  return launcher.launch(launchDetails);
}
