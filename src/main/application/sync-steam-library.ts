import {failure, success, type Result} from '../../shared/result';
import {isInsideFolder} from '../domain/windows-path';
import type {Clock} from '../ports/clock';
import type {
  GameRepository,
  KnownSteamGame,
  LocalGameEntry,
  SteamGameUpdate,
} from '../ports/game-repository';
import type {LibraryEvents} from '../ports/library-events';
import type {InstalledSteamGame, SteamLibrary} from '../ports/steam-library';

export interface SyncSteamLibraryDependencies {
  readonly steamLibrary: SteamLibrary;
  readonly games: GameRepository;
  readonly events: Pick<LibraryEvents, 'libraryChanged'>;
  readonly clock: Clock;
}

export type SyncSteamLibrary = () => Promise<Result<{addedGameCount: number}, 'steamNotFound'>>;

// Asking again while a sync runs answers with that same sync.
export function createSyncSteamLibrary(
  dependencies: SyncSteamLibraryDependencies,
): SyncSteamLibrary {
  let runningSync: ReturnType<SyncSteamLibrary> | undefined;

  return () => {
    runningSync ??= syncSteamLibrary(dependencies).finally(() => {
      runningSync = undefined;
    });
    return runningSync;
  };
}

function isUpToDate(knownGame: KnownSteamGame, installedGame: InstalledSteamGame): boolean {
  return (
    knownGame.isInstalled &&
    knownGame.name === installedGame.name &&
    knownGame.gameFolderPath === installedGame.gameFolderPath
  );
}

/*
 * A game uninstalled from Steam leaves the library but keeps its row, so its playtime comes back with it.
 * A game first added from its folder becomes the Steam one instead of appearing twice.
 */
async function syncSteamLibrary({
  steamLibrary,
  games,
  events,
  clock,
}: SyncSteamLibraryDependencies): ReturnType<SyncSteamLibrary> {
  const listing = await steamLibrary.list();
  if (listing === undefined) {
    return failure('steamNotFound');
  }

  const knownGames = games.listSteamGames();
  const localGames = games.listLocalGames();
  const newGames: InstalledSteamGame[] = [];
  const updatedGames: SteamGameUpdate[] = [];
  const installedGames = new Map(listing.installedGames.map(game => [game.appId, game]));
  for (const installedGame of installedGames.values()) {
    const knownGame = knownGames.find(game => game.appId === installedGame.appId);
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

  const undecidedAppIds = new Set(listing.undecidedAppIds);
  const uninstalledGameIds = knownGames
    .filter(
      game =>
        game.isInstalled && !installedGames.has(game.appId) && !undecidedAppIds.has(game.appId),
    )
    .map(game => game.id);

  if (newGames.length + updatedGames.length + uninstalledGameIds.length > 0) {
    games.saveSteamGames({newGames, updatedGames, uninstalledGameIds, addedAt: clock()});
    events.libraryChanged();
  }
  return success({addedGameCount: newGames.length});
}
