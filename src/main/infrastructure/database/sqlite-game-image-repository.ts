import {and, eq, isNotNull, isNull, ne, or} from 'drizzle-orm';
import type {MetadataProviderId} from '../../../shared/model/game';
import type {
  BannerAwaitingDownload,
  GameImageRepository,
  SavedBanner,
} from '../../ports/game-image-repository';
import type {EstanteDatabase} from './open-database';
import {gameImages, games, providerData} from './schema';

const BANNER = 'banner';

export class SqliteGameImageRepository implements GameImageRepository {
  constructor(private readonly database: EstanteDatabase) {}

  listBannersAwaitingDownload(provider: MetadataProviderId): BannerAwaitingDownload[] {
    return this.database
      .select({
        gameId: providerData.gameId,
        imageUrl: providerData.bannerImageUrl,
        previousFileName: gameImages.fileName,
      })
      .from(providerData)
      .innerJoin(games, eq(games.id, providerData.gameId))
      .leftJoin(
        gameImages,
        and(eq(gameImages.gameId, providerData.gameId), eq(gameImages.kind, BANNER)),
      )
      .where(
        and(
          eq(providerData.provider, provider),
          eq(games.isHidden, false),
          isNotNull(providerData.bannerImageUrl),
          or(isNull(gameImages.sourceUrl), ne(gameImages.sourceUrl, providerData.bannerImageUrl)),
        ),
      )
      .all()
      .flatMap(({gameId, imageUrl, previousFileName}) =>
        imageUrl === null
          ? []
          : [{gameId, imageUrl, previousFileName: previousFileName ?? undefined}],
      );
  }

  saveBanner(gameId: number, banner: SavedBanner): void {
    this.database
      .insert(gameImages)
      .values({gameId, kind: BANNER, ...banner})
      .onConflictDoUpdate({target: [gameImages.gameId, gameImages.kind], set: banner})
      .run();
  }
}
