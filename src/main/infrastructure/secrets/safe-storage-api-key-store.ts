import {join} from 'node:path';
import type {MetadataProviderId} from '../../../shared/model/game';
import type {ApiKeyStore} from '../../ports/api-key-store';
import {canEncryptFiles, EncryptedFile} from './encrypted-file';

export class SafeStorageApiKeyStore implements ApiKeyStore {
  constructor(private readonly folderPath: string) {}

  canStoreSecurely(): Promise<boolean> {
    return canEncryptFiles();
  }

  read(provider: MetadataProviderId): Promise<string | undefined> {
    return this.fileOf(provider).read();
  }

  save(provider: MetadataProviderId, apiKey: string): Promise<void> {
    return this.fileOf(provider).save(apiKey);
  }

  remove(provider: MetadataProviderId): Promise<void> {
    return this.fileOf(provider).remove();
  }

  private fileOf(provider: MetadataProviderId): EncryptedFile {
    return new EncryptedFile(join(this.folderPath, `${provider}-api-key`));
  }
}
