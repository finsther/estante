import {beforeEach, describe, expect, it, vi} from 'vitest';
import type {CoverProviderAccess} from '../ports/cover-provider-access';
import type {CoverProviderCredentialsStore} from '../ports/cover-provider-credentials-store';
import {
  removeCoverProviderCredentials,
  saveCoverProviderCredentials,
} from './cover-provider-credentials';

const credentials = {clientId: 'client-id', clientSecret: 'client-secret'};

const canStoreSecurely = vi.fn<CoverProviderCredentialsStore['canStoreSecurely']>();
const save = vi.fn<CoverProviderCredentialsStore['save']>();
const remove = vi.fn<CoverProviderCredentialsStore['remove']>();
const acceptsCredentials = vi.fn<CoverProviderAccess['acceptsCredentials']>();
const useCredentials = vi.fn<CoverProviderAccess['useCredentials']>();
const libraryChanged = vi.fn();

const dependencies = {
  coverProvider: {current: () => undefined, acceptsCredentials, useCredentials},
  coverProviderCredentials: {canStoreSecurely, read: vi.fn(), save, remove},
  events: {libraryChanged},
};

describe('the cover provider credentials written in Ajustes', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    canStoreSecurely.mockResolvedValue(true);
    acceptsCredentials.mockResolvedValue(true);
  });

  it('keeps the ones the provider accepts and uses them at once', async () => {
    await expect(saveCoverProviderCredentials(dependencies, credentials)).resolves.toEqual({
      ok: true,
      value: undefined,
    });

    expect(save).toHaveBeenCalledWith(credentials);
    expect(useCredentials).toHaveBeenCalledWith(credentials);
    expect(libraryChanged).toHaveBeenCalledOnce();
  });

  it('keeps nothing when the provider turns them down', async () => {
    acceptsCredentials.mockResolvedValue(false);

    await expect(saveCoverProviderCredentials(dependencies, credentials)).resolves.toEqual({
      ok: false,
      error: {code: 'invalidCredentials'},
    });

    expect(save).not.toHaveBeenCalled();
    expect(useCredentials).not.toHaveBeenCalled();
  });

  it('keeps nothing when the system cannot encrypt them', async () => {
    canStoreSecurely.mockResolvedValue(false);

    await expect(saveCoverProviderCredentials(dependencies, credentials)).resolves.toEqual({
      ok: false,
      error: {code: 'secureStorageUnavailable'},
    });

    expect(acceptsCredentials).not.toHaveBeenCalled();
    expect(save).not.toHaveBeenCalled();
  });

  it('forgets them and stops using them', async () => {
    await removeCoverProviderCredentials(dependencies);

    expect(remove).toHaveBeenCalledOnce();
    expect(useCredentials).toHaveBeenCalledWith(undefined);
  });
});
