import {and, eq, isNotNull, isNull, ne, or} from 'drizzle-orm';
import type {ChosenImageKind, MetadataProviderId} from '../../../shared/model/game';
import type {
  BannerAwaitingDownload,
  GameImageRepository,
  SavedImage,
} from '../../ports/game-image-repository';
import type {EstanteDatabase} from './open-database';
import {gameImages, games, providerData} from './schema';

const BANNER = 'banner';

// A chosen banner is kept apart from the provider's, so a new download never replaces it and removing it brings the provider's back.
const storedKinds = {cover: 'cover', banner: 'chosenBanner'} as const satisfies Record<
  ChosenImageKind,
  string
>;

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

  saveBanner(gameId: number, banner: SavedImage): void {
    this.database
      .insert(gameImages)
      .values({gameId, kind: BANNER, ...banner})
      .onConflictDoUpdate({target: [gameImages.gameId, gameImages.kind], set: banner})
      .run();
  }

  findChosenImageFileName(gameId: number, kind: ChosenImageKind): string | undefined {
    return this.database
      .select({fileName: gameImages.fileName})
      .from(gameImages)
      .where(and(eq(gameImages.gameId, gameId), eq(gameImages.kind, storedKinds[kind])))
      .get()?.fileName;
  }

  saveChosenImage(gameId: number, kind: ChosenImageKind, image: SavedImage): void {
    this.database
      .insert(gameImages)
      .values({gameId, kind: storedKinds[kind], ...image})
      .onConflictDoUpdate({target: [gameImages.gameId, gameImages.kind], set: image})
      .run();
  }

  removeChosenImage(gameId: number, kind: ChosenImageKind): void {
    this.database
      .delete(gameImages)
      .where(and(eq(gameImages.gameId, gameId), eq(gameImages.kind, storedKinds[kind])))
      .run();
  }
}
