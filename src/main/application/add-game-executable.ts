import {dirname, parse} from 'node:path';
import {failure, success, type Result} from '../../shared/result';
import {isInsideFolder} from '../domain/windows-path';
import type {Clock} from '../ports/clock';
import type {GameRepository} from '../ports/game-repository';
import type {LibraryEvents} from '../ports/library-events';
import type {IsSharedFolder} from './shared-folders';

export interface AddGameExecutableDependencies {
  readonly games: GameRepository;
  readonly events: LibraryEvents;
  readonly clock: Clock;
  readonly isSharedFolder: IsSharedFolder;
}

// An executable inside an installed store game is that game. Any other's folder names the game, as a scanned game folder would,
// unless it shares that folder with other programs.
export function addGameExecutable(
  {games, events, clock, isSharedFolder}: AddGameExecutableDependencies,
  executablePath: string,
): Result<{gameId: number}, 'gameAlreadyInLibrary'> {
  const gameFolderPath = dirname(executablePath);
  const isStandalone = isSharedFolder(gameFolderPath);
  const storeGame = games
    .listStoreGames()
    .find(game => game.isInstalled && isInsideFolder(executablePath, game.gameFolderPath));
  const knownGame =
    storeGame ??
    games.findLocalGameByExecutable(executablePath) ??
    (isStandalone ? undefined : games.findLocalGameByFolder(gameFolderPath));
  if (knownGame?.isInstalled === true && !knownGame.isHidden) {
    return failure('gameAlreadyInLibrary');
  }

  let gameId: number;
  if (knownGame === undefined) {
    gameId = games.addLocalGame({
      libraryFolderId: null,
      gameFolderPath,
      executablePath,
      ...(isStandalone && {standaloneName: parse(executablePath).name}),
      addedAt: clock(),
    });
  } else {
    gameId = knownGame.id;
    // Stores open their own games, so this leaves a store game as it was.
    games.changeExecutable(gameId, executablePath);
    games.setHidden(gameId, false);
    if (!knownGame.isInstalled) {
      games.bringBackLocalGames([gameId], null);
    }
  }
  events.libraryChanged();
  return success({gameId});
}
