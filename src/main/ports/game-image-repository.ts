import type {MetadataProviderId} from '../../shared/model/game';

export interface BannerAwaitingDownload {
  readonly gameId: number;
  readonly imageUrl: string;
  // The file of the banner this one replaces, when the game was matched to another provider game.
  readonly previousFileName: string | undefined;
}

export interface SavedBanner {
  readonly sourceUrl: string;
  readonly fileName: string;
  readonly savedAt: Date;
}

export interface GameImageRepository {
  listBannersAwaitingDownload(provider: MetadataProviderId): BannerAwaitingDownload[];
  saveBanner(gameId: number, banner: SavedBanner): void;
}
