import {dirname} from 'node:path';
import {failure, success, type Result} from '../../shared/result';
import {isInsideFolder} from '../domain/windows-path';
import type {Clock} from '../ports/clock';
import type {GameRepository} from '../ports/game-repository';
import type {LibraryEvents} from '../ports/library-events';

export interface AddGameExecutableDependencies {
  readonly games: GameRepository;
  readonly events: LibraryEvents;
  readonly clock: Clock;
}

// An executable inside an installed Steam game is that game. Any other's folder names the game, as a scanned game folder would.
export function addGameExecutable(
  {games, events, clock}: AddGameExecutableDependencies,
  executablePath: string,
): Result<{gameId: number}, 'gameAlreadyInLibrary'> {
  const gameFolderPath = dirname(executablePath);
  const steamGame = games
    .listSteamGames()
    .find(game => game.isInstalled && isInsideFolder(executablePath, game.gameFolderPath));
  const knownGame = steamGame ?? games.findLocalGameByFolder(gameFolderPath);
  if (knownGame !== undefined && !knownGame.isHidden) {
    return failure('gameAlreadyInLibrary');
  }

  let gameId: number;
  if (knownGame === undefined) {
    gameId = games.addLocalGame({
      libraryFolderId: null,
      gameFolderPath,
      executablePath,
      addedAt: clock(),
    });
  } else {
    gameId = knownGame.id;
    // Steam opens its own games, so this leaves a Steam game as it was.
    games.changeExecutable(gameId, executablePath);
    games.setHidden(gameId, false);
  }
  events.libraryChanged();
  return success({gameId});
}
