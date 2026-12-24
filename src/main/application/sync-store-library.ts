import type {OnlineStore} from '../../shared/model/game';
import {failure, success, type Result} from '../../shared/result';
import {isInsideFolder} from '../domain/windows-path';
import type {Clock} from '../ports/clock';
import type {
  GameRepository,
  KnownStoreGame,
  LocalGameEntry,
  StoreGameUpdate,
} from '../ports/game-repository';
import type {LibraryEvents} from '../ports/library-events';
import type {InstalledStoreGame, StoreLibrary} from '../ports/store-library';

export interface SyncStoreLibraryDependencies {
  readonly storeLibraries: Readonly<Record<OnlineStore, StoreLibrary>>;
  readonly games: GameRepository;
  readonly events: Pick<LibraryEvents, 'libraryChanged'>;
  readonly clock: Clock;
}

export type SyncStoreLibrary = (
  store: OnlineStore,
) => Promise<Result<{addedGameCount: number}, 'storeNotFound'>>;

// Asking again while a store is being synced answers with that same sync.
export function createSyncStoreLibrary(
  dependencies: SyncStoreLibraryDependencies,
): SyncStoreLibrary {
  const runningSyncs = new Map<OnlineStore, ReturnType<SyncStoreLibrary>>();

  return store => {
    const runningSync = runningSyncs.get(store);
    if (runningSync !== undefined) {
      return runningSync;
    }
    const sync = syncStoreLibrary(dependencies, store).finally(() => {
      runningSyncs.delete(store);
    });
    runningSyncs.set(store, sync);
    return sync;
  };
}

function isUpToDate(knownGame: KnownStoreGame, installedGame: InstalledStoreGame): boolean {
  return (
    knownGame.isInstalled &&
    knownGame.name === installedGame.name &&
    knownGame.gameFolderPath === installedGame.gameFolderPath
  );
}

/*
 * A game uninstalled from its store leaves the library but keeps its row, so its playtime comes back with it.
 * A game first added from its folder becomes the store's one instead of appearing twice.
 */
async function syncStoreLibrary(
  {storeLibraries, games, events, clock}: SyncStoreLibraryDependencies,
  store: OnlineStore,
): ReturnType<SyncStoreLibrary> {
  const listing = await storeLibraries[store].list();
  if (listing === undefined) {
    return failure('storeNotFound');
  }

  const knownGames = games.listStoreGames().filter(game => game.store === store);
  const localGames = games.listLocalGames();
  const newGames: InstalledStoreGame[] = [];
  const updatedGames: StoreGameUpdate[] = [];
  const installedGames = new Map(listing.installedGames.map(game => [game.storeGameId, game]));
  for (const installedGame of installedGames.values()) {
    const knownGame = knownGames.find(game => game.storeGameId === installedGame.storeGameId);
    const localGame: LocalGameEntry | undefined = localGames.find(game =>
      isInsideFolder(game.gameFolderPath, installedGame.gameFolderPath),
    );
    if (knownGame !== undefined) {
      if (!isUpToDate(knownGame, installedGame)) {
        updatedGames.push({...installedGame, gameId: knownGame.id});
      }
    } else if (localGame === undefined) {
      newGames.push(installedGame);
    } else {
      updatedGames.push({...installedGame, gameId: localGame.id});
    }
  }

  const undecidedGameIds = new Set(listing.undecidedGameIds);
  const uninstalledGameIds = knownGames
    .filter(
      game =>
        game.isInstalled &&
        !installedGames.has(game.storeGameId) &&
        !undecidedGameIds.has(game.storeGameId),
    )
    .map(game => game.id);

  if (newGames.length + updatedGames.length + uninstalledGameIds.length > 0) {
    games.saveStoreGames({store, newGames, updatedGames, uninstalledGameIds, addedAt: clock()});
    events.libraryChanged();
  }
  return success({addedGameCount: newGames.length});
}
