import type {GameSummary} from '../../shared/model/game';
import type {GameLaunchDetails} from './game-launcher';
import type {InstalledSteamGame} from './steam-library';

export interface NewLocalGame {
  readonly libraryFolderId: number | null;
  readonly gameFolderPath: string;
  readonly executablePath: string;
  readonly addedAt: Date;
}

export interface LocalGameEntry {
  readonly id: number;
  readonly gameFolderPath: string;
  readonly isHidden: boolean;
}

export interface KnownSteamGame extends InstalledSteamGame {
  readonly id: number;
  readonly isHidden: boolean;
  readonly isInstalled: boolean;
}

export interface SteamGameUpdate extends InstalledSteamGame {
  readonly gameId: number;
}

export interface SteamGameChanges {
  readonly newGames: readonly InstalledSteamGame[];
  // A local game named here becomes a Steam game and keeps everything saved about it.
  readonly updatedGames: readonly SteamGameUpdate[];
  readonly uninstalledGameIds: readonly number[];
  readonly addedAt: Date;
}

export interface GameRepository {
  list(): GameSummary[];
  findLaunchDetails(gameId: number): GameLaunchDetails | undefined;
  findLocalGameByFolder(gameFolderPath: string): LocalGameEntry | undefined;
  listLocalGames(): LocalGameEntry[];
  listSteamGames(): KnownSteamGame[];
  addLocalGame(newGame: NewLocalGame): number;
  addLocalGames(newGames: readonly NewLocalGame[]): void;
  saveSteamGames(changes: SteamGameChanges): void;
  // False for a game that Estante does not open by its executable.
  changeExecutable(gameId: number, executablePath: string): boolean;
  setHidden(gameId: number, isHidden: boolean): boolean;
}
