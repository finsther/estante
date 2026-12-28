import type {ProviderCover, SearchedGame} from './game-cover-provider';

export interface GameCoverSearch {
  readonly searchedGame: SearchedGame;
  readonly searchedAt: Date;
  // Undefined when the provider had no cover for the game.
  readonly cover: ProviderCover | undefined;
}

export interface GameCoverRepository {
  findSearch(gameId: number): GameCoverSearch | undefined;
  saveSearch(gameId: number, search: GameCoverSearch): void;
}
