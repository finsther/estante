import type {MetadataProviderId} from '../../shared/model/game';
import type {ProviderGame} from './game-metadata-provider';

export interface GameAwaitingMetadata {
  readonly gameId: number;
  // The name its store gives the game, or the name of its folder.
  readonly gameName: string;
}

export interface GameMetadataRepository {
  listGamesAwaitingMetadata(
    provider: MetadataProviderId,
    retryGamesNotFoundBefore: Date,
  ): GameAwaitingMetadata[];
  saveProviderGame(
    gameId: number,
    provider: MetadataProviderId,
    providerGame: ProviderGame,
    fetchedAt: Date,
  ): void;
  saveNoProviderGame(gameId: number, provider: MetadataProviderId, fetchedAt: Date): void;
  findSourceUrl(gameId: number, provider: MetadataProviderId): string | undefined;
}
