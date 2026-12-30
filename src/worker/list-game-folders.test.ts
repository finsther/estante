import type * as fileSystem from 'node:fs/promises';
import {mkdir, mkdtemp, rm, stat, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {listGameFolders} from './list-game-folders';

vi.mock('node:fs/promises', {spy: true});

let libraryFolderPath: string;

async function createFile(relativePath: string, sizeInBytes = 1): Promise<void> {
  const filePath = join(libraryFolderPath, relativePath);
  await mkdir(join(filePath, '..'), {recursive: true});
  await writeFile(filePath, Buffer.alloc(sizeInBytes));
}

describe('listGameFolders', () => {
  beforeEach(async () => {
    libraryFolderPath = await mkdtemp(join(tmpdir(), 'estante-library-'));
  });

  afterEach(async () => {
    await rm(libraryFolderPath, {recursive: true, force: true});
  });

  it('treats each first-level folder as a game and finds its executables', async () => {
    await createFile('Celeste/Celeste.exe', 10);
    await createFile('Celeste/Content/readme.txt');
    await createFile('Stray/Hk_project/Binaries/Win64/Stray-Win64-Shipping.exe', 20);
    await createFile('notes.txt');

    const listing = await listGameFolders(libraryFolderPath, vi.fn());

    expect(listing.isFound).toBe(true);
    const gameFolders = listing.isFound ? listing.gameFolders : [];
    expect(gameFolders.map(gameFolder => gameFolder.name).toSorted()).toEqual(['Celeste', 'Stray']);
    expect(gameFolders.find(gameFolder => gameFolder.name === 'Stray')?.executables).toEqual([
      {
        relativePath: join('Hk_project', 'Binaries', 'Win64', 'Stray-Win64-Shipping.exe'),
        absolutePath: join(
          libraryFolderPath,
          'Stray/Hk_project/Binaries/Win64/Stray-Win64-Shipping.exe',
        ),
        sizeInBytes: 20,
      },
    ]);
  });

  it('does not search deeper than four folders inside a game', async () => {
    await createFile('Deep/one/two/three/four/Deep.exe');

    const listing = await listGameFolders(libraryFolderPath, vi.fn());

    expect(listing.isFound && listing.gameFolders[0]?.executables).toEqual([]);
  });

  it('reports progress once per game folder', async () => {
    await createFile('First/First.exe');
    await createFile('Second/Second.exe');
    const onProgress = vi.fn();

    await listGameFolders(libraryFolderPath, onProgress);

    expect(onProgress.mock.calls).toEqual([
      [0, 2],
      [1, 2],
      [2, 2],
    ]);
  });

  it('skips an executable that cannot be read and goes on with the rest', async () => {
    await createFile('Celeste/Celeste.exe');
    await createFile('Celeste/Locked.exe');
    vi.mocked(stat).mockImplementation(async path => {
      if (String(path).endsWith('Locked.exe')) {
        throw new Error('EPERM: operation not permitted');
      }
      const {stat: readRealFile} = await vi.importActual<typeof fileSystem>('node:fs/promises');
      return readRealFile(path);
    });

    const listing = await listGameFolders(libraryFolderPath, vi.fn());

    expect(listing).toMatchObject({
      isFound: true,
      gameFolders: [{name: 'Celeste', executables: [{relativePath: 'Celeste.exe'}]}],
    });
  });

  it('says when the library folder no longer exists', async () => {
    await expect(listGameFolders(join(libraryFolderPath, 'missing'), vi.fn())).resolves.toEqual({
      isFound: false,
    });
  });
});
