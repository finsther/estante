import type {GameSummary, OnlineStore} from '../../shared/model/game';
import type {PlayedGame} from '../../shared/model/play-history';
import type {GameLaunchDetails} from './game-launcher';
import type {InstalledStoreGame} from './store-library';

export interface NewLocalGame {
  readonly libraryFolderId: number | null;
  readonly gameFolderPath: string;
  readonly executablePath: string;
  // Only for an executable that shares its folder with other programs, so the folder cannot name it or tell it apart.
  readonly standaloneName?: string;
  readonly addedAt: Date;
}

export interface LocalGameEntry {
  readonly id: number;
  // The executable itself when it shares its folder with other programs.
  readonly gameFolderPath: string;
  readonly isHidden: boolean;
  // False since the folder it was found in was removed.
  readonly isInstalled: boolean;
}

export interface KnownStoreGame extends InstalledStoreGame {
  readonly store: OnlineStore;
  readonly id: number;
  readonly isHidden: boolean;
  readonly isInstalled: boolean;
}

export interface StoreGameUpdate extends InstalledStoreGame {
  readonly gameId: number;
}

export interface StoreGameChanges {
  readonly store: OnlineStore;
  readonly newGames: readonly InstalledStoreGame[];
  // A local game named here becomes a game of the store and keeps everything saved about it.
  readonly updatedGames: readonly StoreGameUpdate[];
  readonly uninstalledGameIds: readonly number[];
  readonly addedAt: Date;
}

export interface GameRepository {
  list(): GameSummary[];
  // Includes the games that left the library, whose playtime is kept.
  listPlayed(): PlayedGame[];
  findLaunchDetails(gameId: number): GameLaunchDetails | undefined;
  findLocalGameByFolder(gameFolderPath: string): LocalGameEntry | undefined;
  findLocalGameByExecutable(executablePath: string): LocalGameEntry | undefined;
  listLocalGames(): LocalGameEntry[];
  listStoreGames(): KnownStoreGame[];
  addLocalGame(newGame: NewLocalGame): number;
  addLocalGames(newGames: readonly NewLocalGame[]): void;
  bringBackLocalGames(gameIds: readonly number[], libraryFolderId: number | null): void;
  saveStoreGames(changes: StoreGameChanges): void;
  // False for a game that Estante does not open by its executable.
  changeExecutable(gameId: number, executablePath: string): boolean;
  // False for a game that Estante does not open by its executable.
  changeLaunchArguments(gameId: number, launchArguments: string): boolean;
  setHidden(gameId: number, isHidden: boolean): boolean;
  setFavorite(gameId: number, isFavorite: boolean): boolean;
}
