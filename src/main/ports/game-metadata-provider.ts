import type {
  GameMetadata,
  MetadataProviderId,
  ProviderGameCandidate,
} from '../../shared/model/game';

export interface ProviderGame {
  readonly providerGameId: string;
  readonly sourceUrl: string;
  readonly metadata: GameMetadata;
  readonly bannerImageUrl: string | null;
  readonly rawData: unknown;
}

export interface GameMetadataProvider {
  readonly id: MetadataProviderId;
  // Resolves to undefined when the provider has no game with this name; rejects when it cannot be reached.
  findGame(name: string): Promise<ProviderGame | undefined>;
  // Both reject when the provider cannot be reached.
  searchGames(query: string): Promise<ProviderGameCandidate[]>;
  readGame(providerGameId: string): Promise<ProviderGame>;
}
