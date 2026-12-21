import type {MetadataProviderId} from '../../shared/model/game';

export interface ApiKeyStore {
  // False when the system offers no encryption, so a key would be left readable on disk.
  canStoreSecurely(): Promise<boolean>;
  read(provider: MetadataProviderId): Promise<string | undefined>;
  save(provider: MetadataProviderId, apiKey: string): Promise<void>;
  remove(provider: MetadataProviderId): Promise<void>;
}
