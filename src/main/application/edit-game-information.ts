import {findEdits, type GameInformation} from '../../shared/model/game-information';
import {failure, success, type Result} from '../../shared/result';
import type {GameEditRepository} from '../ports/game-edit-repository';
import type {GameRepository} from '../ports/game-repository';
import type {LibraryEvents} from '../ports/library-events';

export interface EditGameInformationDependencies {
  readonly games: Pick<GameRepository, 'list' | 'changeLaunchArguments'>;
  readonly edits: GameEditRepository;
  readonly events: Pick<LibraryEvents, 'libraryChanged'>;
}

// Only what differs from the original is saved, so everything else keeps following the provider.
export function editGameInformation(
  {games, edits, events}: EditGameInformationDependencies,
  gameId: number,
  written: GameInformation,
  launchArguments?: string,
): Result<undefined, 'unknownGame'> {
  const game = games.list().find(({id}) => id === gameId);
  if (game === undefined) {
    return failure('unknownGame');
  }
  if (launchArguments !== undefined && !games.changeLaunchArguments(gameId, launchArguments)) {
    return failure('unknownGame');
  }
  const changedFields = findEdits(game.originalInformation, written);
  if (Object.keys(changedFields).length === 0) {
    edits.remove(gameId);
  } else {
    edits.save(gameId, changedFields);
  }
  events.libraryChanged();
  return success(undefined);
}
