import {failure, success, type Result} from '../../shared/result';
import {chooseMainExecutable} from '../domain/choose-main-executable';
import {isInsideFolder} from '../domain/windows-path';
import type {Clock} from '../ports/clock';
import type {GameRepository, NewLocalGame} from '../ports/game-repository';
import type {LibraryEvents} from '../ports/library-events';
import type {LibraryFolderRepository} from '../ports/library-folder-repository';
import type {LibraryFolderScanner} from '../ports/library-folder-scanner';

export interface ScanLibraryFolderDependencies {
  readonly libraryFolders: LibraryFolderRepository;
  readonly games: GameRepository;
  readonly scanner: LibraryFolderScanner;
  readonly events: LibraryEvents;
  readonly clock: Clock;
}

export interface ScanSummary {
  readonly addedGameCount: number;
}

export type ScanLibraryFolder = (
  libraryFolderId: number,
) => Promise<Result<ScanSummary, 'unknownLibraryFolder'>>;

export function createScanLibraryFolder(
  dependencies: ScanLibraryFolderDependencies,
): ScanLibraryFolder {
  const runningScans = new Map<number, ReturnType<ScanLibraryFolder>>();

  return libraryFolderId => {
    const runningScan = runningScans.get(libraryFolderId);
    if (runningScan !== undefined) {
      return runningScan;
    }
    const scan = scanLibraryFolder(dependencies, libraryFolderId).finally(() => {
      runningScans.delete(libraryFolderId);
    });
    runningScans.set(libraryFolderId, scan);
    return scan;
  };
}

async function scanLibraryFolder(
  {libraryFolders, games, scanner, events, clock}: ScanLibraryFolderDependencies,
  libraryFolderId: number,
): ReturnType<ScanLibraryFolder> {
  const libraryFolder = libraryFolders.findById(libraryFolderId);
  if (libraryFolder === undefined) {
    return failure('unknownLibraryFolder');
  }

  const listing = await scanner
    .list(libraryFolder.path, progress => {
      events.scanProgressed({libraryFolderId, ...progress});
    })
    .catch((error: unknown) => {
      // With nothing left to scan, the folder no longer shows as being scanned.
      events.scanProgressed({libraryFolderId, scannedFolderCount: 0, totalFolderCount: 0});
      throw error;
    });
  const scannedAt = clock();

  if (!listing.isFound) {
    libraryFolders.recordScan(libraryFolderId, scannedAt, false);
    events.libraryChanged();
    return success({addedGameCount: 0});
  }

  const knownGames = new Map(games.listLocalGames().map(game => [game.gameFolderPath, game]));
  const storeGames = games.listStoreGames();
  const foundGames = listing.gameFolders
    .filter(gameFolder => knownGames.get(gameFolder.path)?.isInstalled !== true)
    .flatMap((gameFolder): NewLocalGame[] => {
      const mainExecutable = chooseMainExecutable(gameFolder.name, gameFolder.executables);
      if (
        mainExecutable === undefined ||
        storeGames.some(game => isInsideFolder(mainExecutable.absolutePath, game.gameFolderPath))
      ) {
        return [];
      }
      return [
        {
          libraryFolderId,
          gameFolderPath: gameFolder.path,
          executablePath: mainExecutable.absolutePath,
          addedAt: scannedAt,
        },
      ];
    });

  const newGames = foundGames.filter(game => !knownGames.has(game.gameFolderPath));
  const returningGameIds = foundGames.flatMap(
    game => knownGames.get(game.gameFolderPath)?.id ?? [],
  );
  games.addLocalGames(newGames);
  games.bringBackLocalGames(returningGameIds, libraryFolderId);
  libraryFolders.recordScan(libraryFolderId, scannedAt, true);
  events.libraryChanged();
  return success({addedGameCount: newGames.length});
}
