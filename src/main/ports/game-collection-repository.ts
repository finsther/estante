import type {GameCollection} from '../../shared/model/game-collection';

export interface GameCollectionRepository {
  list(): GameCollection[];
  // False when the game is not in the library.
  add(name: string, firstGameId: number, createdAt: Date): boolean;
  rename(collectionId: number, name: string): boolean;
  remove(collectionId: number): boolean;
  // False when the collection or the game does not exist.
  setGame(collectionId: number, gameId: number, isInCollection: boolean): boolean;
}
