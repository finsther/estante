import type {GameSummary} from '../../shared/model/game';
import type {GameLaunchDetails} from './game-launcher';

export interface NewLocalGame {
  readonly libraryFolderId: number;
  readonly gameFolderPath: string;
  readonly executablePath: string;
  readonly addedAt: Date;
}

export interface GameRepository {
  list(): GameSummary[];
  findLaunchDetails(gameId: number): GameLaunchDetails | undefined;
  listLocalGameFolderPaths(): Set<string>;
  addLocalGames(newGames: readonly NewLocalGame[]): void;
}
