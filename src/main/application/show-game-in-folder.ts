import {failure, success, type Result} from '../../shared/result';
import type {FileExplorer} from '../ports/file-explorer';
import type {GameRepository} from '../ports/game-repository';

export interface ShowGameInFolderDependencies {
  readonly games: GameRepository;
  readonly fileExplorer: FileExplorer;
}

export function showGameInFolder(
  {games, fileExplorer}: ShowGameInFolderDependencies,
  gameId: number,
): Result<undefined, 'unknownGame'> {
  const launchDetails = games.findLaunchDetails(gameId);
  if (launchDetails === undefined) {
    return failure('unknownGame');
  }
  fileExplorer.showItem(
    launchDetails.store === 'local' ? launchDetails.executablePath : launchDetails.gameFolderPath,
  );
  return success(undefined);
}
