import type {Clock} from '../ports/clock';
import type {GameMetadataProvider} from '../ports/game-metadata-provider';
import type {GameMetadataRepository} from '../ports/game-metadata-repository';
import type {LibraryEvents} from '../ports/library-events';
import {lookUpEachGame} from './look-up-each-game';
import {runOnePassAtATime} from './run-one-pass-at-a-time';

export interface SyncGameMetadataDependencies {
  readonly metadata: GameMetadataRepository;
  // Read on every pass, so a key saved in Ajustes is used from the next one.
  readonly metadataProviders: {
    current(): Pick<GameMetadataProvider, 'id' | 'findGame'> | undefined;
  };
  readonly events: Pick<LibraryEvents, 'libraryChanged'>;
  readonly clock: Clock;
}

export type SyncGameMetadata = () => Promise<void>;

// The provider keeps adding games, so one it did not have is looked up again after a week.
const NOT_FOUND_RETRY_INTERVAL_IN_MILLISECONDS = 7 * 24 * 60 * 60 * 1000;

// Games added while a sync runs are picked up by one more pass.
export function createSyncGameMetadata(
  dependencies: SyncGameMetadataDependencies,
): SyncGameMetadata {
  return runOnePassAtATime(() => syncAwaitingGames(dependencies));
}

// A game whose lookup fails stays awaiting for the next pass.
async function syncAwaitingGames({
  metadata,
  metadataProviders,
  events,
  clock,
}: SyncGameMetadataDependencies): Promise<void> {
  const provider = metadataProviders.current();
  if (provider === undefined) {
    return;
  }
  const retryGamesNotFoundBefore = new Date(
    clock().getTime() - NOT_FOUND_RETRY_INTERVAL_IN_MILLISECONDS,
  );
  const awaitingGames = metadata.listGamesAwaitingMetadata(provider.id, retryGamesNotFoundBefore);
  await lookUpEachGame(awaitingGames, async ({gameId, gameName}) => {
    const providerGame = await provider.findGame(gameName);
    if (providerGame === undefined) {
      metadata.saveNoProviderGame(gameId, provider.id, clock());
    } else {
      metadata.saveProviderGame(gameId, provider.id, providerGame, clock());
      events.libraryChanged();
    }
  });
}
