import {failure, success, type Result} from '../../shared/result';
import type {GameRepository} from '../ports/game-repository';
import type {LibraryEvents} from '../ports/library-events';

export interface SetFavoriteGameDependencies {
  readonly games: GameRepository;
  readonly events: LibraryEvents;
}

export function setFavoriteGame(
  {games, events}: SetFavoriteGameDependencies,
  gameId: number,
  isFavorite: boolean,
): Result<undefined, 'unknownGame'> {
  if (!games.setFavorite(gameId, isFavorite)) {
    return failure('unknownGame');
  }
  events.libraryChanged();
  return success(undefined);
}
