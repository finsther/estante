import {and, eq, isNull, lt, or} from 'drizzle-orm';
import {basename} from 'node:path';
import type {MetadataProviderId} from '../../../shared/model/game';
import type {ProviderGame} from '../../ports/game-metadata-provider';
import type {
  GameAwaitingMetadata,
  GameMetadataRepository,
} from '../../ports/game-metadata-repository';
import type {EstanteDatabase} from './open-database';
import {gameLaunch, games, providerData} from './schema';

export class SqliteGameMetadataRepository implements GameMetadataRepository {
  constructor(private readonly database: EstanteDatabase) {}

  listGamesAwaitingMetadata(
    provider: MetadataProviderId,
    retryGamesNotFoundBefore: Date,
  ): GameAwaitingMetadata[] {
    return this.database
      .select({
        gameId: games.id,
        storeName: games.storeName,
        gameFolderPath: gameLaunch.gameFolderPath,
      })
      .from(games)
      .innerJoin(gameLaunch, eq(gameLaunch.gameId, games.id))
      .leftJoin(
        providerData,
        and(eq(providerData.gameId, games.id), eq(providerData.provider, provider)),
      )
      .where(
        and(
          eq(games.isHidden, false),
          eq(games.isInstalled, true),
          or(
            isNull(providerData.gameId),
            and(
              isNull(providerData.providerGameId),
              lt(providerData.fetchedAt, retryGamesNotFoundBefore),
            ),
          ),
        ),
      )
      .all()
      .map(({gameId, storeName, gameFolderPath}) => ({
        gameId,
        gameName: storeName ?? basename(gameFolderPath),
      }));
  }

  saveProviderGame(
    gameId: number,
    provider: MetadataProviderId,
    providerGame: ProviderGame,
    fetchedAt: Date,
  ): void {
    const values = {
      providerGameId: providerGame.providerGameId,
      sourceUrl: providerGame.sourceUrl,
      metadata: providerGame.metadata,
      rawData: providerGame.rawData,
      bannerImageUrl: providerGame.bannerImageUrl,
      fetchedAt,
    };
    this.database
      .insert(providerData)
      .values({gameId, provider, ...values})
      .onConflictDoUpdate({target: [providerData.gameId, providerData.provider], set: values})
      .run();
  }

  saveNoProviderGame(gameId: number, provider: MetadataProviderId, fetchedAt: Date): void {
    const values = {
      providerGameId: null,
      sourceUrl: null,
      metadata: null,
      rawData: null,
      bannerImageUrl: null,
      fetchedAt,
    };
    this.database
      .insert(providerData)
      .values({gameId, provider, ...values})
      .onConflictDoUpdate({target: [providerData.gameId, providerData.provider], set: values})
      .run();
  }

  findSourceUrl(gameId: number, provider: MetadataProviderId): string | undefined {
    const row = this.database
      .select({sourceUrl: providerData.sourceUrl})
      .from(providerData)
      .where(and(eq(providerData.gameId, gameId), eq(providerData.provider, provider)))
      .get();
    return row?.sourceUrl ?? undefined;
  }
}
