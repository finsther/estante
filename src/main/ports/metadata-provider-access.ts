import type {GameMetadataProvider} from './game-metadata-provider';

export interface MetadataProviderAccess {
  // Undefined until the user saves a key in Ajustes.
  current(): GameMetadataProvider | undefined;
  // Resolves to false when the provider turns the key down; rejects when it cannot be reached.
  acceptsApiKey(apiKey: string): Promise<boolean>;
  useApiKey(apiKey: string | undefined): void;
}
