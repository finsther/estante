import type {MetadataProviderId} from '../../shared/model/game';
import {failure, success, type Result} from '../../shared/result';
import type {Clock} from '../ports/clock';
import type {GameMetadataRepository} from '../ports/game-metadata-repository';
import type {GameRepository} from '../ports/game-repository';
import type {LibraryEvents} from '../ports/library-events';
import type {SearchProviderGamesDependencies} from './search-provider-games';

export interface ChooseProviderGameDependencies extends SearchProviderGamesDependencies {
  readonly games: GameRepository;
  readonly metadata: GameMetadataRepository;
  readonly events: Pick<LibraryEvents, 'libraryChanged'>;
  readonly clock: Clock;
}

// The chosen game replaces whatever the provider matched by name, and the sync never revisits it.
export async function chooseProviderGame(
  {games, metadata, metadataProviders, events, clock}: ChooseProviderGameDependencies,
  gameId: number,
  provider: MetadataProviderId,
  providerGameId: string,
): Promise<Result<undefined, 'unknownGame' | 'providerUnavailable'>> {
  if (games.findLaunchDetails(gameId) === undefined) {
    return failure('unknownGame');
  }
  const metadataProvider = metadataProviders.current();
  if (metadataProvider?.id !== provider) {
    return failure('providerUnavailable');
  }
  const providerGame = await metadataProvider.readGame(providerGameId);
  metadata.saveProviderGame(gameId, provider, providerGame, clock());
  events.libraryChanged();
  return success(undefined);
}
