import type {ApiKeySource} from '../../shared/model/metadata-provider-settings';
import type {GameMetadataProvider} from './game-metadata-provider';

export interface MetadataProviderAccess {
  // Undefined while there is no key to reach the provider with.
  current(): GameMetadataProvider | undefined;
  apiKeySource(): ApiKeySource;
  // Resolves to false when the provider turns the key down; rejects when it cannot be reached.
  acceptsApiKey(apiKey: string): Promise<boolean>;
  // Without the user's key, the key built into Estante is used again.
  useApiKey(userApiKey: string | undefined): void;
}
