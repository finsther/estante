import type {Clock} from '../ports/clock';
import type {GameMetadataProvider} from '../ports/game-metadata-provider';
import type {GameMetadataRepository} from '../ports/game-metadata-repository';
import type {LibraryEvents} from '../ports/library-events';

export interface SyncGameMetadataDependencies {
  readonly metadata: GameMetadataRepository;
  readonly provider: GameMetadataProvider;
  readonly events: Pick<LibraryEvents, 'libraryChanged'>;
  readonly clock: Clock;
}

export type SyncGameMetadata = () => Promise<void>;

// Games added while a sync runs are picked up by one more pass instead of a second sync in parallel.
export function createSyncGameMetadata(
  dependencies: SyncGameMetadataDependencies,
): SyncGameMetadata {
  let runningSync: Promise<void> | undefined;
  let isAnotherPassNeeded = false;

  async function syncUntilNothingIsAwaiting(): Promise<void> {
    await syncAwaitingGames(dependencies);
    if (isAnotherPassNeeded) {
      isAnotherPassNeeded = false;
      await syncUntilNothingIsAwaiting();
    }
  }

  return () => {
    if (runningSync !== undefined) {
      isAnotherPassNeeded = true;
      return runningSync;
    }
    runningSync = syncUntilNothingIsAwaiting().finally(() => {
      runningSync = undefined;
    });
    return runningSync;
  };
}

// A rejected lookup stops the pass, so an offline start leaves every game awaiting for the next one.
async function syncAwaitingGames({
  metadata,
  provider,
  events,
  clock,
}: SyncGameMetadataDependencies): Promise<void> {
  for (const game of metadata.listGamesAwaitingMetadata(provider.id)) {
    const providerGame = await provider.findGame(game.folderName);
    if (providerGame === undefined) {
      metadata.saveNoProviderGame(game.gameId, provider.id, clock());
    } else {
      metadata.saveProviderGame(game.gameId, provider.id, providerGame, clock());
      events.libraryChanged();
    }
  }
}
