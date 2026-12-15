import type {GameSummary} from '../../shared/model/game';

export interface NewLocalGame {
  readonly libraryFolderId: number;
  readonly gameFolderPath: string;
  readonly executablePath: string;
  readonly addedAt: Date;
}

export interface GameRepository {
  list(): GameSummary[];
  listLocalGameFolderPaths(): Set<string>;
  addLocalGames(newGames: readonly NewLocalGame[]): void;
}
