import {failure, success, type Result} from '../../shared/result';
import type {GameRepository} from '../ports/game-repository';
import type {LibraryEvents} from '../ports/library-events';

export interface ChangeGameExecutableDependencies {
  readonly games: GameRepository;
  readonly events: LibraryEvents;
}

export function changeGameExecutable(
  {games, events}: ChangeGameExecutableDependencies,
  gameId: number,
  executablePath: string,
): Result<undefined, 'unknownGame'> {
  if (!games.changeExecutable(gameId, executablePath)) {
    return failure('unknownGame');
  }
  events.libraryChanged();
  return success(undefined);
}
