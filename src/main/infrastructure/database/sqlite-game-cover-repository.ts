import {eq} from 'drizzle-orm';
import type {GameCoverRepository, GameCoverSearch} from '../../ports/game-cover-repository';
import type {EstanteDatabase} from './open-database';
import {coverSearches} from './schema';

export class SqliteGameCoverRepository implements GameCoverRepository {
  constructor(private readonly database: EstanteDatabase) {}

  findSearch(gameId: number): GameCoverSearch | undefined {
    const row = this.database
      .select()
      .from(coverSearches)
      .where(eq(coverSearches.gameId, gameId))
      .get();
    if (row === undefined) {
      return undefined;
    }
    const {searchedName, searchedReleaseYear, searchedAt, providerGameId, imageUrl} = row;
    return {
      searchedGame: {name: searchedName, releaseYear: searchedReleaseYear},
      searchedAt,
      cover: providerGameId === null || imageUrl === null ? undefined : {providerGameId, imageUrl},
    };
  }

  saveSearch(gameId: number, {searchedGame, searchedAt, cover}: GameCoverSearch): void {
    const values = {
      searchedName: searchedGame.name,
      searchedReleaseYear: searchedGame.releaseYear,
      searchedAt,
      providerGameId: cover?.providerGameId ?? null,
      imageUrl: cover?.imageUrl ?? null,
    };
    this.database
      .insert(coverSearches)
      .values({gameId, ...values})
      .onConflictDoUpdate({target: coverSearches.gameId, set: values})
      .run();
  }
}
