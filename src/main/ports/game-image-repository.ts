import type {ChosenImageKind} from '../../shared/model/game';

export type ProviderImageKind = 'banner' | 'cover';

export interface ImageAwaitingDownload {
  readonly gameId: number;
  readonly imageUrl: string;
  // The file of the image this one replaces, when the game was matched to another provider game.
  readonly previousFileName: string | undefined;
}

export interface SavedImage {
  readonly sourceUrl: string;
  readonly fileName: string;
  readonly savedAt: Date;
}

export interface GameImageRepository {
  listProviderImagesAwaitingDownload(kind: ProviderImageKind): ImageAwaitingDownload[];
  saveProviderImage(gameId: number, kind: ProviderImageKind, image: SavedImage): void;
  findChosenImageFileName(gameId: number, kind: ChosenImageKind): string | undefined;
  saveChosenImage(gameId: number, kind: ChosenImageKind, image: SavedImage): void;
  removeChosenImage(gameId: number, kind: ChosenImageKind): void;
}
