import type {GameSummary} from '../../shared/model/game';
import type {GameLaunchDetails} from './game-launcher';

export interface NewLocalGame {
  readonly libraryFolderId: number | null;
  readonly gameFolderPath: string;
  readonly executablePath: string;
  readonly addedAt: Date;
}

export interface LocalGameEntry {
  readonly id: number;
  readonly isHidden: boolean;
}

export interface GameRepository {
  list(): GameSummary[];
  findLaunchDetails(gameId: number): GameLaunchDetails | undefined;
  findLocalGameByFolder(gameFolderPath: string): LocalGameEntry | undefined;
  listLocalGameFolderPaths(): Set<string>;
  addLocalGame(newGame: NewLocalGame): number;
  addLocalGames(newGames: readonly NewLocalGame[]): void;
  changeExecutable(gameId: number, executablePath: string): boolean;
  setHidden(gameId: number, isHidden: boolean): boolean;
}
