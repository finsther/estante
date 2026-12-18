import {failure, success, type Result} from '../../shared/result';
import type {GameRepository} from '../ports/game-repository';
import type {LibraryEvents} from '../ports/library-events';

export interface SetGameInLibraryDependencies {
  readonly games: GameRepository;
  readonly events: LibraryEvents;
}

// Removing only hides the game: its files stay on disk and a rescan does not bring it back.
export function setGameInLibrary(
  {games, events}: SetGameInLibraryDependencies,
  gameId: number,
  isInLibrary: boolean,
): Result<undefined, 'unknownGame'> {
  if (!games.setHidden(gameId, !isInLibrary)) {
    return failure('unknownGame');
  }
  events.libraryChanged();
  return success(undefined);
}
