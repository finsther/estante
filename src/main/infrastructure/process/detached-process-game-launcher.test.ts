import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {describe, expect, it, vi} from 'vitest';
import {DetachedProcessGameLauncher} from './detached-process-game-launcher';

vi.mock('electron-log/main', () => ({default: {warn: vi.fn()}}));

describe('DetachedProcessGameLauncher', () => {
  it('starts the executable and lets it run on its own', async () => {
    const launcher = new DetachedProcessGameLauncher();

    await expect(
      launcher.launch({executablePath: process.execPath, gameFolderPath: tmpdir()}),
    ).resolves.toEqual({ok: true, value: undefined});
  });

  it('reports an executable that no longer exists', async () => {
    const launcher = new DetachedProcessGameLauncher();

    await expect(
      launcher.launch({
        executablePath: join(tmpdir(), 'estante-missing-game', 'game.exe'),
        gameFolderPath: tmpdir(),
      }),
    ).resolves.toEqual({ok: false, error: {code: 'launchFailed'}});
  });
});
