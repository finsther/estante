import {and, eq, isNotNull, isNull, ne, or} from 'drizzle-orm';
import type {ChosenImageKind, MetadataProviderId} from '../../../shared/model/game';
import type {
  GameImageRepository,
  ImageAwaitingDownload,
  ProviderImageKind,
  SavedImage,
} from '../../ports/game-image-repository';
import type {EstanteDatabase} from './open-database';
import {coverSearches, gameImages, games, providerData} from './schema';

const BANNER_PROVIDER: MetadataProviderId = 'rawg';

type StoredKind = (typeof gameImages.$inferSelect)['kind'];

// A chosen image is kept apart from the provider's, so a new download never replaces it and removing it brings the provider's back.
const storedChosenKinds = {
  cover: 'cover',
  banner: 'chosenBanner',
} as const satisfies Record<ChosenImageKind, StoredKind>;

const storedProviderKinds = {
  cover: 'providerCover',
  banner: 'banner',
} as const satisfies Record<ProviderImageKind, StoredKind>;

export class SqliteGameImageRepository implements GameImageRepository {
  constructor(private readonly database: EstanteDatabase) {}

  listProviderImagesAwaitingDownload(kind: ProviderImageKind): ImageAwaitingDownload[] {
    const providerImages = this.providerImagesOf(kind);
    return this.database
      .select({
        gameId: providerImages.gameId,
        imageUrl: providerImages.imageUrl,
        previousFileName: gameImages.fileName,
      })
      .from(providerImages)
      .innerJoin(games, eq(games.id, providerImages.gameId))
      .leftJoin(
        gameImages,
        and(
          eq(gameImages.gameId, providerImages.gameId),
          eq(gameImages.kind, storedProviderKinds[kind]),
        ),
      )
      .where(
        and(
          eq(games.isHidden, false),
          isNotNull(providerImages.imageUrl),
          or(isNull(gameImages.sourceUrl), ne(gameImages.sourceUrl, providerImages.imageUrl)),
        ),
      )
      .all()
      .flatMap(({gameId, imageUrl, previousFileName}) =>
        imageUrl === null
          ? []
          : [{gameId, imageUrl, previousFileName: previousFileName ?? undefined}],
      );
  }

  saveProviderImage(gameId: number, kind: ProviderImageKind, image: SavedImage): void {
    this.saveImage(gameId, storedProviderKinds[kind], image);
  }

  findChosenImageFileName(gameId: number, kind: ChosenImageKind): string | undefined {
    return this.database
      .select({fileName: gameImages.fileName})
      .from(gameImages)
      .where(and(eq(gameImages.gameId, gameId), eq(gameImages.kind, storedChosenKinds[kind])))
      .get()?.fileName;
  }

  saveChosenImage(gameId: number, kind: ChosenImageKind, image: SavedImage): void {
    this.saveImage(gameId, storedChosenKinds[kind], image);
  }

  removeChosenImage(gameId: number, kind: ChosenImageKind): void {
    this.database
      .delete(gameImages)
      .where(and(eq(gameImages.gameId, gameId), eq(gameImages.kind, storedChosenKinds[kind])))
      .run();
  }

  private providerImagesOf(kind: ProviderImageKind) {
    return kind === 'cover'
      ? this.database
          .select({gameId: coverSearches.gameId, imageUrl: coverSearches.imageUrl})
          .from(coverSearches)
          .as('provider_images')
      : this.database
          .select({gameId: providerData.gameId, imageUrl: providerData.bannerImageUrl})
          .from(providerData)
          .where(eq(providerData.provider, BANNER_PROVIDER))
          .as('provider_images');
  }

  private saveImage(gameId: number, kind: StoredKind, image: SavedImage): void {
    this.database
      .insert(gameImages)
      .values({gameId, kind, ...image})
      .onConflictDoUpdate({target: [gameImages.gameId, gameImages.kind], set: image})
      .run();
  }
}
