import {join} from 'node:path';
import {
  coverProviderCredentialsSchema,
  type CoverProviderCredentials,
} from '../../../shared/model/cover-provider';
import type {CoverProviderCredentialsStore} from '../../ports/cover-provider-credentials-store';
import {canEncryptFiles, EncryptedFile} from './encrypted-file';

// Credentials that cannot be understood are asked for again instead of keeping Estante from starting.
function parseCredentials(text: string): CoverProviderCredentials | undefined {
  try {
    return coverProviderCredentialsSchema.parse(JSON.parse(text));
  } catch {
    return undefined;
  }
}

export class SafeStorageCoverProviderCredentialsStore implements CoverProviderCredentialsStore {
  private readonly file: EncryptedFile;

  constructor(folderPath: string) {
    this.file = new EncryptedFile(join(folderPath, 'igdb-credentials'));
  }

  canStoreSecurely(): Promise<boolean> {
    return canEncryptFiles();
  }

  async read(): Promise<CoverProviderCredentials | undefined> {
    const text = await this.file.read();
    return text === undefined ? undefined : parseCredentials(text);
  }

  save(credentials: CoverProviderCredentials): Promise<void> {
    return this.file.save(JSON.stringify(credentials));
  }

  remove(): Promise<void> {
    return this.file.remove();
  }
}
