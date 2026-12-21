import type {MetadataProviderId} from '../../shared/model/game';
import {failure, success, type Result} from '../../shared/result';
import type {ApiKeyStore} from '../ports/api-key-store';
import type {LibraryEvents} from '../ports/library-events';
import type {MetadataProviderAccess} from '../ports/metadata-provider-access';

export interface MetadataProviderApiKeyDependencies {
  readonly metadataProviders: MetadataProviderAccess;
  readonly apiKeys: ApiKeyStore;
  // A new key may reach games that had no metadata yet.
  readonly events: Pick<LibraryEvents, 'libraryChanged'>;
}

// The key is checked with the provider first, so a mistyped one never replaces a working one.
export async function saveMetadataProviderApiKey(
  {metadataProviders, apiKeys, events}: MetadataProviderApiKeyDependencies,
  provider: MetadataProviderId,
  apiKey: string,
): Promise<Result<undefined, 'secureStorageUnavailable' | 'invalidApiKey'>> {
  if (!(await apiKeys.canStoreSecurely())) {
    return failure('secureStorageUnavailable');
  }
  if (!(await metadataProviders.acceptsApiKey(apiKey))) {
    return failure('invalidApiKey');
  }
  await apiKeys.save(provider, apiKey);
  metadataProviders.useApiKey(apiKey);
  events.libraryChanged();
  return success(undefined);
}

export async function removeMetadataProviderApiKey(
  {metadataProviders, apiKeys, events}: MetadataProviderApiKeyDependencies,
  provider: MetadataProviderId,
): Promise<void> {
  await apiKeys.remove(provider);
  metadataProviders.useApiKey(undefined);
  events.libraryChanged();
}
