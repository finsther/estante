import {mkdtemp, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {beforeEach, describe, expect, it, vi} from 'vitest';
import {DetachedProcessGameLauncher} from './detached-process-game-launcher';

vi.mock('electron-log/main', () => ({default: {warn: vi.fn()}}));
const openPath = vi.hoisted(() => vi.fn<(path: string) => Promise<string>>());
vi.mock('electron', () => ({shell: {openPath}}));

async function createFileWithoutPermissionToRun(): Promise<string> {
  const folderPath = await mkdtemp(join(tmpdir(), 'estante-launcher-'));
  const executablePath = join(folderPath, 'game.exe');
  await writeFile(executablePath, '', {mode: 0o644});
  return executablePath;
}

describe('DetachedProcessGameLauncher', () => {
  beforeEach(() => {
    openPath.mockReset();
  });

  it('starts the executable and lets it run on its own', async () => {
    const launcher = new DetachedProcessGameLauncher();

    await expect(
      launcher.launch({store: 'local', executablePath: process.execPath, gameFolderPath: tmpdir()}),
    ).resolves.toEqual({ok: true, value: undefined});
  });

  it('reports an executable that no longer exists', async () => {
    const launcher = new DetachedProcessGameLauncher();

    await expect(
      launcher.launch({
        store: 'local',
        executablePath: join(tmpdir(), 'estante-missing-game', 'game.exe'),
        gameFolderPath: tmpdir(),
      }),
    ).resolves.toEqual({ok: false, error: {code: 'launchFailed'}});
  });

  it('opens through the shell on Windows when the executable asks for administrator rights', async () => {
    openPath.mockResolvedValue('');
    const executablePath = await createFileWithoutPermissionToRun();
    const launcher = new DetachedProcessGameLauncher('win32');

    await expect(
      launcher.launch({store: 'local', executablePath, gameFolderPath: tmpdir()}),
    ).resolves.toEqual({
      ok: true,
      value: undefined,
    });
    expect(openPath).toHaveBeenCalledWith(executablePath);
  });

  it('reports a launch the shell could not open', async () => {
    openPath.mockResolvedValue('The operation was canceled by the user.');
    const executablePath = await createFileWithoutPermissionToRun();
    const launcher = new DetachedProcessGameLauncher('win32');

    await expect(
      launcher.launch({store: 'local', executablePath, gameFolderPath: tmpdir()}),
    ).resolves.toEqual({
      ok: false,
      error: {code: 'launchFailed'},
    });
  });
});
