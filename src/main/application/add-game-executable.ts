import {dirname} from 'node:path';
import {failure, success, type Result} from '../../shared/result';
import type {Clock} from '../ports/clock';
import type {GameRepository} from '../ports/game-repository';
import type {LibraryEvents} from '../ports/library-events';

export interface AddGameExecutableDependencies {
  readonly games: GameRepository;
  readonly events: LibraryEvents;
  readonly clock: Clock;
}

// The executable's folder names the game, as a scanned game folder would.
export function addGameExecutable(
  {games, events, clock}: AddGameExecutableDependencies,
  executablePath: string,
): Result<{gameId: number}, 'gameAlreadyInLibrary'> {
  const gameFolderPath = dirname(executablePath);
  const knownGame = games.findLocalGameByFolder(gameFolderPath);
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
    games.changeExecutable(gameId, executablePath);
    games.setHidden(gameId, false);
  }
  events.libraryChanged();
  return success({gameId});
}
