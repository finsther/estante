import {mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {SafeStorageCoverProviderCredentialsStore} from './safe-storage-cover-provider-credentials-store';

// Stands in for the encryption of the operating system: the text comes out unreadable and goes back in.
vi.mock('electron', () => ({
  safeStorage: {
    isAsyncEncryptionAvailable: () => Promise.resolve(true),
    encryptStringAsync: (text: string) =>
      Promise.resolve(Buffer.from(Buffer.from(text).toString('base64'))),
    decryptStringAsync: (encryptedText: Buffer) =>
      Promise.resolve({
        result: Buffer.from(encryptedText.toString(), 'base64').toString(),
        shouldReEncrypt: false,
      }),
  },
}));
vi.mock('electron-log/main', () => ({default: {warn: vi.fn()}}));

const credentials = {clientId: 'client-id', clientSecret: 'client-secret'};

let folderPath: string;

describe('SafeStorageCoverProviderCredentialsStore', () => {
  beforeEach(async () => {
    folderPath = await mkdtemp(join(tmpdir(), 'estante-keys-'));
  });

  afterEach(async () => {
    await rm(folderPath, {recursive: true});
  });

  it('gives back the saved credentials, which are never readable on disk', async () => {
    const store = new SafeStorageCoverProviderCredentialsStore(folderPath);
    await expect(store.read()).resolves.toBeUndefined();

    await store.save(credentials);

    await expect(store.read()).resolves.toEqual(credentials);
    const savedText = await readFile(join(folderPath, 'igdb-credentials'), 'utf8');
    expect(savedText).not.toContain(credentials.clientSecret);
  });

  it('forgets the removed ones', async () => {
    const store = new SafeStorageCoverProviderCredentialsStore(folderPath);
    await store.save(credentials);

    await store.remove();

    await expect(store.read()).resolves.toBeUndefined();
  });

  it('goes on without credentials it cannot understand', async () => {
    await writeFile(join(folderPath, 'igdb-credentials'), 'damaged');

    await expect(
      new SafeStorageCoverProviderCredentialsStore(folderPath).read(),
    ).resolves.toBeUndefined();
  });
});
