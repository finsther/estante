import {beforeEach, describe, expect, it, vi} from 'vitest';
import type {ApiKeyStore} from '../ports/api-key-store';
import type {MetadataProviderAccess} from '../ports/metadata-provider-access';
import {
  removeMetadataProviderApiKey,
  saveMetadataProviderApiKey,
} from './save-metadata-provider-api-key';

const acceptedApiKey = 'accepted-key';

const canStoreSecurely = vi.fn<ApiKeyStore['canStoreSecurely']>();
const save = vi.fn<ApiKeyStore['save']>();
const remove = vi.fn<ApiKeyStore['remove']>();
const acceptsApiKey = vi.fn<MetadataProviderAccess['acceptsApiKey']>();
const useApiKey = vi.fn<MetadataProviderAccess['useApiKey']>();
const libraryChanged = vi.fn();

const dependencies = {
  metadataProviders: {
    current: () => undefined,
    apiKeySource: () => 'none' as const,
    acceptsApiKey,
    useApiKey,
  },
  apiKeys: {canStoreSecurely, read: vi.fn(), save, remove},
  events: {libraryChanged},
};

describe('the provider key chosen in Ajustes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    canStoreSecurely.mockResolvedValue(true);
    acceptsApiKey.mockImplementation(apiKey => Promise.resolve(apiKey === acceptedApiKey));
  });

  it('keeps a key the provider accepts and uses it at once', async () => {
    await expect(saveMetadataProviderApiKey(dependencies, 'rawg', acceptedApiKey)).resolves.toEqual(
      {ok: true, value: undefined},
    );

    expect(save).toHaveBeenCalledWith('rawg', acceptedApiKey);
    expect(useApiKey).toHaveBeenCalledWith(acceptedApiKey);
    expect(libraryChanged).toHaveBeenCalledOnce();
  });

  it('keeps nothing when the provider turns the key down', async () => {
    await expect(saveMetadataProviderApiKey(dependencies, 'rawg', 'mistyped-key')).resolves.toEqual(
      {ok: false, error: {code: 'invalidApiKey'}},
    );

    expect(save).not.toHaveBeenCalled();
    expect(useApiKey).not.toHaveBeenCalled();
  });

  it('keeps nothing when the system cannot encrypt it', async () => {
    canStoreSecurely.mockResolvedValue(false);

    await expect(saveMetadataProviderApiKey(dependencies, 'rawg', acceptedApiKey)).resolves.toEqual(
      {ok: false, error: {code: 'secureStorageUnavailable'}},
    );

    expect(acceptsApiKey).not.toHaveBeenCalled();
    expect(save).not.toHaveBeenCalled();
  });

  it('rejects when the provider cannot be reached and keeps the current key', async () => {
    acceptsApiKey.mockRejectedValue(new Error('getaddrinfo ENOTFOUND api.rawg.io'));

    await expect(saveMetadataProviderApiKey(dependencies, 'rawg', acceptedApiKey)).rejects.toThrow(
      'ENOTFOUND',
    );
    expect(save).not.toHaveBeenCalled();
    expect(useApiKey).not.toHaveBeenCalled();
  });

  it('forgets the key and goes back to the one built into Estante', async () => {
    await removeMetadataProviderApiKey(dependencies, 'rawg');

    expect(remove).toHaveBeenCalledWith('rawg');
    expect(useApiKey).toHaveBeenCalledWith(undefined);
    expect(libraryChanged).toHaveBeenCalledOnce();
  });
});
