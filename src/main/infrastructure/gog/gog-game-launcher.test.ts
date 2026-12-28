import {mkdtemp, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join, win32} from 'node:path';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {success} from '../../../shared/result';
import {createInMemoryWindowsRegistry} from '../../testing/in-memory-windows-registry';
import type {startDetachedProcess} from '../process/start-detached-process';
import {GogGameLauncher} from './gog-game-launcher';
import {GOG_GAMES_KEY, GogRegistry} from './gog-registry';

vi.mock('electron-log/main', () => ({default: {warn: vi.fn()}}));
vi.mock('electron', () => ({shell: {}}));

const galaxyPathsKey = String.raw`SOFTWARE\WOW6432Node\GOG.com\GalaxyClient\paths`;
const witcherKey = win32.join(GOG_GAMES_KEY, '1207664643');
const witcher = {
  exe: String.raw`D:\GOG\The Witcher 3\bin\witcher3.exe`,
  launchParam: '-lang "es"',
  workingDir: String.raw`D:\GOG\The Witcher 3\bin`,
};

let temporaryFolder: string;

describe('GogGameLauncher', () => {
  const startProcess = vi.fn<typeof startDetachedProcess>();
  const launchDetails = {
    store: 'gog',
    storeGameId: '1207664643',
    gameFolderPath: String.raw`D:\GOG\The Witcher 3`,
  } as const;

  beforeEach(async () => {
    temporaryFolder = await mkdtemp(join(tmpdir(), 'estante-gog-'));
    startProcess.mockReset().mockResolvedValue(success(undefined));
  });

  afterEach(async () => {
    await rm(temporaryFolder, {recursive: true, force: true});
  });

  it('opens the game itself, with its own arguments, without GOG Galaxy', async () => {
    const registry = createInMemoryWindowsRegistry({
      [witcherKey]: witcher,
      // What an uninstalled Galaxy leaves behind.
      [galaxyPathsKey]: {
        client: join(temporaryFolder, 'missing'),
      },
    });

    await new GogGameLauncher(new GogRegistry(registry), startProcess).launch(launchDetails);

    expect(startProcess).toHaveBeenCalledWith({
      executablePath: String.raw`D:\GOG\The Witcher 3\bin\witcher3.exe`,
      workingFolderPath: String.raw`D:\GOG\The Witcher 3\bin`,
      commandLineArguments: '-lang "es"',
    });
  });

  it('asks GOG Galaxy to run the game when it is installed', async () => {
    const galaxyPath = join(temporaryFolder, 'GalaxyClient.exe');
    await writeFile(galaxyPath, '');
    const gogRegistry = new GogRegistry(createInMemoryWindowsRegistry({[witcherKey]: witcher}));
    vi.spyOn(gogRegistry, 'findGalaxyPath').mockReturnValue(galaxyPath);

    await new GogGameLauncher(gogRegistry, startProcess).launch(launchDetails);

    expect(startProcess).toHaveBeenCalledWith({
      executablePath: galaxyPath,
      workingFolderPath: temporaryFolder,
      commandLineArguments: String.raw`/command=runGame /gameId=1207664643 /path="D:\GOG\The Witcher 3"`,
    });
  });

  it('finds GOG Galaxy where its installer wrote it down', () => {
    const registry = createInMemoryWindowsRegistry({
      [galaxyPathsKey]: {
        client: String.raw`C:\Program Files (x86)\GOG Galaxy`,
      },
    });

    expect(new GogRegistry(registry).findGalaxyPath()).toBe(
      String.raw`C:\Program Files (x86)\GOG Galaxy\GalaxyClient.exe`,
    );
    expect(new GogRegistry(createInMemoryWindowsRegistry({})).findGalaxyPath()).toBeUndefined();
  });

  it('reports a game GOG no longer knows', async () => {
    await expect(
      new GogGameLauncher(new GogRegistry(createInMemoryWindowsRegistry({})), startProcess).launch(
        launchDetails,
      ),
    ).resolves.toEqual({ok: false, error: {code: 'launchFailed'}});
    expect(startProcess).not.toHaveBeenCalled();
  });
});
