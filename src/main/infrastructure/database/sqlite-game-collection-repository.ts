import {and, eq} from 'drizzle-orm';
import type {GameCollection} from '../../../shared/model/game-collection';
import type {GameCollectionRepository} from '../../ports/game-collection-repository';
import type {EstanteDatabase} from './open-database';
import {collectionGames, collections, games} from './schema';

export class SqliteGameCollectionRepository implements GameCollectionRepository {
  private readonly nameOrder = new Intl.Collator(undefined, {numeric: true, sensitivity: 'base'});

  constructor(private readonly database: EstanteDatabase) {}

  list(): GameCollection[] {
    const gameIdsByCollection = Map.groupBy(
      this.database.select().from(collectionGames).all(),
      ({collectionId}) => collectionId,
    );
    return this.database
      .select({id: collections.id, name: collections.name})
      .from(collections)
      .all()
      .map(collection => ({
        ...collection,
        gameIds: (gameIdsByCollection.get(collection.id) ?? []).map(({gameId}) => gameId),
      }))
      .toSorted((first, second) => this.nameOrder.compare(first.name, second.name));
  }

  add(name: string, firstGameId: number, createdAt: Date): boolean {
    if (!this.hasGame(firstGameId)) {
      return false;
    }
    this.database.transaction(transaction => {
      const {collectionId} = transaction
        .insert(collections)
        .values({name, createdAt})
        .returning({collectionId: collections.id})
        .get();
      transaction.insert(collectionGames).values({collectionId, gameId: firstGameId}).run();
    });
    return true;
  }

  rename(collectionId: number, name: string): boolean {
    const {changes} = this.database
      .update(collections)
      .set({name})
      .where(eq(collections.id, collectionId))
      .run();
    return changes > 0;
  }

  remove(collectionId: number): boolean {
    const {changes} = this.database
      .delete(collections)
      .where(eq(collections.id, collectionId))
      .run();
    return changes > 0;
  }

  setGame(collectionId: number, gameId: number, isInCollection: boolean): boolean {
    if (!this.hasCollection(collectionId) || !this.hasGame(gameId)) {
      return false;
    }
    if (isInCollection) {
      this.database
        .insert(collectionGames)
        .values({collectionId, gameId})
        .onConflictDoNothing()
        .run();
    } else {
      this.database
        .delete(collectionGames)
        .where(
          and(eq(collectionGames.collectionId, collectionId), eq(collectionGames.gameId, gameId)),
        )
        .run();
    }
    return true;
  }

  private hasCollection(collectionId: number): boolean {
    return (
      this.database
        .select({id: collections.id})
        .from(collections)
        .where(eq(collections.id, collectionId))
        .get() !== undefined
    );
  }

  private hasGame(gameId: number): boolean {
    return (
      this.database.select({id: games.id}).from(games).where(eq(games.id, gameId)).get() !==
      undefined
    );
  }
}
