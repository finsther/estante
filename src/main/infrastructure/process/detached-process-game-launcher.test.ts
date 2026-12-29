import type {Shell, ShortcutDetails} from 'electron';
import {existsSync, writeFileSync} from 'node:fs';
import {mkdtemp, readFile, realpath, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {dirname, join} from 'node:path';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {DetachedProcessGameLauncher} from './detached-process-game-launcher';

const {warn, openPath, writeShortcutLink} = vi.hoisted(() => ({
  warn: vi.fn<(message: string) => void>(),
  openPath: vi.fn<Shell['openPath']>(),
  writeShortcutLink: vi.fn<(shortcutPath: string, details: ShortcutDetails) => boolean>(),
}));
vi.mock('electron-log/main', () => ({default: {warn}}));
vi.mock('electron', () => ({shell: {openPath, writeShortcutLink}}));

const launchArguments = String.raw`-profile "D:\Mis juegos\Celeste\perfil" -windowed`;

async function createFileWithoutPermissionToRun(): Promise<string> {
  const folderPath = await mkdtemp(join(tmpdir(), 'estante-launcher-'));
  const executablePath = join(folderPath, 'game.exe');
  await writeFile(executablePath, '', {mode: 0o644});
  return executablePath;
}

describe('DetachedProcessGameLauncher', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  beforeEach(() => {
    warn.mockReset();
    openPath.mockReset();
    writeShortcutLink.mockReset();
  });

  it('starts the executable and lets it run on its own', async () => {
    const launcher = new DetachedProcessGameLauncher();

    await expect(
      launcher.launch({
        store: 'local',
        executablePath: process.execPath,
        launchArguments: '',
        gameFolderPath: tmpdir(),
      }),
    ).resolves.toEqual({ok: true, value: undefined});
  });

  it('starts a game from the folder of its executable, even inside the folder of the game', async () => {
    const outputFolderPath = await mkdtemp(join(tmpdir(), 'estante-launcher-'));
    const outputPath = join(outputFolderPath, 'working-folder.txt');
    vi.stubEnv('ESTANTE_TEST_OUTPUT', outputPath);
    const launcher = new DetachedProcessGameLauncher();

    await launcher.launch({
      store: 'local',
      executablePath: process.execPath,
      launchArguments:
        "--eval=require('node:fs').writeFileSync(process.env.ESTANTE_TEST_OUTPUT,process.cwd())",
      gameFolderPath: tmpdir(),
    });

    const executableFolderPath = await realpath(dirname(process.execPath));
    await vi.waitFor(
      async () => {
        expect(await readFile(outputPath, 'utf8')).toBe(executableFolderPath);
      },
      {timeout: 4000},
    );
  });

  it('reports an executable that no longer exists', async () => {
    const launcher = new DetachedProcessGameLauncher();

    await expect(
      launcher.launch({
        store: 'local',
        executablePath: join(tmpdir(), 'estante-missing-game', 'game.exe'),
        launchArguments: '',
        gameFolderPath: tmpdir(),
      }),
    ).resolves.toEqual({ok: false, error: {code: 'launchFailed'}});
  });

  it('opens through the shell on Windows when the executable asks for administrator rights', async () => {
    openPath.mockResolvedValue('');
    const executablePath = await createFileWithoutPermissionToRun();
    const launcher = new DetachedProcessGameLauncher('win32');

    await expect(
      launcher.launch({
        store: 'local',
        executablePath,
        launchArguments: '',
        gameFolderPath: tmpdir(),
      }),
    ).resolves.toEqual({
      ok: true,
      value: undefined,
    });
    expect(openPath).toHaveBeenCalledWith(executablePath);
    expect(writeShortcutLink).not.toHaveBeenCalled();
  });

  it('reports a launch the shell could not open', async () => {
    openPath.mockResolvedValue('The operation was canceled by the user.');
    const executablePath = await createFileWithoutPermissionToRun();
    const launcher = new DetachedProcessGameLauncher('win32');

    await expect(
      launcher.launch({
        store: 'local',
        executablePath,
        launchArguments: '',
        gameFolderPath: tmpdir(),
      }),
    ).resolves.toEqual({
      ok: false,
      error: {code: 'launchFailed'},
    });
  });

  it('gives the parameters to an executable that asks for administrator rights through a shortcut', async () => {
    writeShortcutLink.mockImplementation(shortcutPath => {
      writeFileSync(shortcutPath, '');
      return true;
    });
    openPath.mockImplementation(path => Promise.resolve(existsSync(path) ? '' : 'Missing'));
    const executablePath = await createFileWithoutPermissionToRun();
    const launcher = new DetachedProcessGameLauncher('win32');

    await expect(
      launcher.launch({store: 'local', executablePath, launchArguments, gameFolderPath: tmpdir()}),
    ).resolves.toEqual({ok: true, value: undefined});

    const shortcutPath = writeShortcutLink.mock.lastCall?.[0] ?? '';
    expect(shortcutPath).toMatch(/\.lnk$/);
    expect(writeShortcutLink).toHaveBeenCalledExactlyOnceWith(shortcutPath, {
      target: executablePath,
      args: launchArguments,
      cwd: dirname(executablePath),
    });
    expect(openPath).toHaveBeenCalledExactlyOnceWith(shortcutPath);
    expect(existsSync(dirname(shortcutPath))).toBe(false);
  });

  it('never opens the game without its parameters when the shortcut cannot be written', async () => {
    writeShortcutLink.mockReturnValue(false);
    const executablePath = await createFileWithoutPermissionToRun();
    const launcher = new DetachedProcessGameLauncher('win32');

    await expect(
      launcher.launch({store: 'local', executablePath, launchArguments, gameFolderPath: tmpdir()}),
    ).resolves.toEqual({ok: false, error: {code: 'launchFailed'}});
    expect(openPath).not.toHaveBeenCalled();
  });

  it('keeps the parameters out of the log when the game cannot be opened', async () => {
    const launcher = new DetachedProcessGameLauncher();

    await launcher.launch({
      store: 'local',
      executablePath: join(tmpdir(), 'estante-missing-game', 'game.exe'),
      launchArguments,
      gameFolderPath: tmpdir(),
    });

    expect(warn).toHaveBeenCalledOnce();
    expect(JSON.stringify(warn.mock.calls)).not.toContain('perfil');
  });
});
