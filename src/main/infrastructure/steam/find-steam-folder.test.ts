import {describe, expect, it, vi} from 'vitest';
import {findSteamFolder, type SteamFolderSearch} from './find-steam-folder';

vi.mock('electron-log/main', () => ({default: {warn: vi.fn()}}));

const programFilesPath = String.raw`C:\Program Files (x86)`;

function search(changes: Partial<SteamFolderSearch>): SteamFolderSearch {
  return {
    platform: 'win32',
    programFilesPath,
    readRegistryText: () => Promise.resolve(undefined),
    ...changes,
  };
}

describe('findSteamFolder', () => {
  it('reads the folder Steam wrote in the registry, which uses forward slashes', async () => {
    const readRegistryText = vi.fn(() => Promise.resolve('d:/programas/steam'));

    await expect(findSteamFolder(search({readRegistryText}))).resolves.toBe(
      String.raw`d:\programas\steam`,
    );
    expect(readRegistryText).toHaveBeenCalledWith(String.raw`Software\Valve\Steam`, 'SteamPath');
  });

  it('tries the default folder when the registry has none or cannot be read', async () => {
    const defaultFolder = String.raw`C:\Program Files (x86)\Steam`;

    await expect(findSteamFolder(search({}))).resolves.toBe(defaultFolder);
    await expect(
      findSteamFolder(search({readRegistryText: () => Promise.reject(new Error('No koffi'))})),
    ).resolves.toBe(defaultFolder);
  });

  it('looks for Steam only on Windows', async () => {
    await expect(findSteamFolder(search({platform: 'darwin'}))).resolves.toBeUndefined();
  });
});
