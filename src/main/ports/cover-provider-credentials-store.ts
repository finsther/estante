import type {CoverProviderCredentials} from '../../shared/model/cover-provider';

export interface CoverProviderCredentialsStore {
  // False when the system offers no encryption, so the credentials would be left readable on disk.
  canStoreSecurely(): Promise<boolean>;
  read(): Promise<CoverProviderCredentials | undefined>;
  save(credentials: CoverProviderCredentials): Promise<void>;
  remove(): Promise<void>;
}
