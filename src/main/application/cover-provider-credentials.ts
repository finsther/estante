import type {CoverProviderCredentials} from '../../shared/model/cover-provider';
import {failure, success, type Result} from '../../shared/result';
import type {CoverProviderAccess} from '../ports/cover-provider-access';
import type {CoverProviderCredentialsStore} from '../ports/cover-provider-credentials-store';
import type {LibraryEvents} from '../ports/library-events';

export interface CoverProviderCredentialsDependencies {
  readonly coverProvider: CoverProviderAccess;
  readonly coverProviderCredentials: CoverProviderCredentialsStore;
  // New credentials may reach games that had no cover yet.
  readonly events: Pick<LibraryEvents, 'libraryChanged'>;
}

// They are checked with the provider first, so mistyped ones never replace working ones.
export async function saveCoverProviderCredentials(
  {coverProvider, coverProviderCredentials, events}: CoverProviderCredentialsDependencies,
  credentials: CoverProviderCredentials,
): Promise<Result<undefined, 'secureStorageUnavailable' | 'invalidCredentials'>> {
  if (!(await coverProviderCredentials.canStoreSecurely())) {
    return failure('secureStorageUnavailable');
  }
  if (!(await coverProvider.acceptsCredentials(credentials))) {
    return failure('invalidCredentials');
  }
  await coverProviderCredentials.save(credentials);
  coverProvider.useCredentials(credentials);
  events.libraryChanged();
  return success(undefined);
}

export async function removeCoverProviderCredentials({
  coverProvider,
  coverProviderCredentials,
}: Omit<CoverProviderCredentialsDependencies, 'events'>): Promise<void> {
  await coverProviderCredentials.remove();
  coverProvider.useCredentials(undefined);
}
