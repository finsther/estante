import {safeStorage} from 'electron';
import log from 'electron-log/main';
import {mkdir, readFile, rm, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import type {MetadataProviderId} from '../../../shared/model/game';
import type {ApiKeyStore} from '../../ports/api-key-store';

// Keys are encrypted by the operating system (DPAPI on Windows), so only this user can read them.
export class SafeStorageApiKeyStore implements ApiKeyStore {
  constructor(private readonly folderPath: string) {}

  canStoreSecurely(): Promise<boolean> {
    return safeStorage.isAsyncEncryptionAvailable();
  }

  async read(provider: MetadataProviderId): Promise<string | undefined> {
    let encryptedApiKey: Buffer;
    try {
      encryptedApiKey = await readFile(this.filePathOf(provider));
    } catch {
      return undefined;
    }
    try {
      const {result: apiKey, shouldReEncrypt} =
        await safeStorage.decryptStringAsync(encryptedApiKey);
      if (shouldReEncrypt) {
        await this.save(provider, apiKey);
      }
      return apiKey;
    } catch (error) {
      // A key encrypted for another Windows user or machine cannot be read back; Estante goes on without it.
      log.warn(
        `The saved ${provider} key could not be read`,
        error instanceof Error ? error.message : error,
      );
      return undefined;
    }
  }

  async save(provider: MetadataProviderId, apiKey: string): Promise<void> {
    await mkdir(this.folderPath, {recursive: true});
    await writeFile(this.filePathOf(provider), await safeStorage.encryptStringAsync(apiKey));
  }

  async remove(provider: MetadataProviderId): Promise<void> {
    await rm(this.filePathOf(provider), {force: true});
  }

  private filePathOf(provider: MetadataProviderId): string {
    return join(this.folderPath, `${provider}-api-key`);
  }
}
