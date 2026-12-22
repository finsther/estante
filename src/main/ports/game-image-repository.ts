import type {ChosenImageKind, MetadataProviderId} from '../../shared/model/game';

export interface BannerAwaitingDownload {
  readonly gameId: number;
  readonly imageUrl: string;
  // The file of the banner this one replaces, when the game was matched to another provider game.
  readonly previousFileName: string | undefined;
}

export interface SavedImage {
  readonly sourceUrl: string;
  readonly fileName: string;
  readonly savedAt: Date;
}

export interface GameImageRepository {
  listBannersAwaitingDownload(provider: MetadataProviderId): BannerAwaitingDownload[];
  saveBanner(gameId: number, banner: SavedImage): void;
  findChosenImageFileName(gameId: number, kind: ChosenImageKind): string | undefined;
  saveChosenImage(gameId: number, kind: ChosenImageKind, image: SavedImage): void;
  removeChosenImage(gameId: number, kind: ChosenImageKind): void;
}
