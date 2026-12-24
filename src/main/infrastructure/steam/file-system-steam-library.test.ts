import {mkdir, mkdtemp, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {FileSystemSteamLibrary} from './file-system-steam-library';

const logWarning = vi.hoisted(() => vi.fn());
vi.mock('electron-log/main', () => ({default: {warn: logWarning}}));

const FULLY_INSTALLED = 4;
const UPDATE_REQUIRED = 2;
const UPDATE_STARTED = 1024;

let temporaryFolder: string;
let steamFolder: string;
let secondDrive: string;

async function writeLibraryFolders(folders: Record<string, readonly string[]>): Promise<void> {
  const entries = Object.entries(folders).map(([path, appIds], index) => {
    const apps = appIds.map(appId => `"${appId}" "1024"`).join('\n');
    return `"${String(index)}" { "path" "${path.replaceAll('\\', '\\\\')}" "apps" { ${apps} } }`;
  });
  await writeFile(
    join(steamFolder, 'steamapps', 'libraryfolders.vdf'),
    `"libraryfolders"\n{\n${entries.join('\n')}\n}\n`,
  );
}

interface Manifest {
  readonly name?: string;
  readonly stateFlags?: number;
  readonly folderName?: string;
}

async function writeManifest(
  libraryFolder: string,
  appId: string,
  {name = `Juego ${appId}`, stateFlags = FULLY_INSTALLED, folderName}: Manifest = {},
): Promise<void> {
  await writeFile(
    join(libraryFolder, 'steamapps', `appmanifest_${appId}.acf`),
    `"AppState"\n{\n\t"appid"\t\t"${appId}"\n\t"name"\t\t"${name}"\n\t"StateFlags"\t\t"${String(stateFlags)}"\n\t"installdir"\t\t"${folderName ?? name}"\n}\n`,
  );
}

async function installGame(
  libraryFolder: string,
  appId: string,
  manifest: Manifest = {},
): Promise<string> {
  const name = manifest.name ?? `Juego ${appId}`;
  const gameFolderPath = join(libraryFolder, 'steamapps', 'common', manifest.folderName ?? name);
  await mkdir(gameFolderPath, {recursive: true});
  await writeManifest(libraryFolder, appId, manifest);
  return gameFolderPath;
}

function list(folder: string | undefined = steamFolder) {
  return new FileSystemSteamLibrary(() => Promise.resolve(folder)).list();
}

describe('FileSystemSteamLibrary', () => {
  beforeEach(async () => {
    logWarning.mockClear();
    temporaryFolder = await mkdtemp(join(tmpdir(), 'estante-steam-'));
    steamFolder = join(temporaryFolder, 'Steam');
    secondDrive = join(temporaryFolder, 'SteamLibrary');
    await mkdir(join(steamFolder, 'steamapps'), {recursive: true});
    await mkdir(join(secondDrive, 'steamapps'), {recursive: true});
  });

  afterEach(async () => {
    await rm(temporaryFolder, {recursive: true, force: true});
  });

  it('lists the games installed in every library folder', async () => {
    await writeLibraryFolders({[steamFolder]: ['100'], [secondDrive]: ['200']});
    const firstFolder = await installGame(steamFolder, '100', {
      name: 'Hollow Knight',
      folderName: 'HollowKnight',
    });
    const secondFolder = await installGame(secondDrive, '200');

    await expect(list()).resolves.toEqual({
      installedGames: [
        {storeGameId: '100', name: 'Hollow Knight', gameFolderPath: firstFolder},
        {storeGameId: '200', name: 'Juego 200', gameFolderPath: secondFolder},
      ],
      undecidedGameIds: [],
    });
  });

  it("leaves out Steam's own tools and games whose folder is gone", async () => {
    await writeLibraryFolders({[steamFolder]: ['228980', '100']});
    await installGame(steamFolder, '228980', {
      name: 'Steamworks Common Redistributables',
      folderName: 'Steamworks Shared',
    });
    await writeManifest(steamFolder, '100');

    await expect(list()).resolves.toEqual({installedGames: [], undecidedGameIds: []});
  });

  it('keeps an installed game that has an update waiting', async () => {
    await writeLibraryFolders({[steamFolder]: ['100']});
    await installGame(steamFolder, '100', {stateFlags: FULLY_INSTALLED + UPDATE_REQUIRED});

    await expect(list()).resolves.toMatchObject({installedGames: [{storeGameId: '100'}]});
  });

  it('does not decide on what is downloading, unreadable or in a drive that is not connected', async () => {
    const missingDrive = join(temporaryFolder, 'Disconnected');
    await writeLibraryFolders({[steamFolder]: ['100', '101', '102'], [missingDrive]: ['200']});
    await installGame(steamFolder, '100', {stateFlags: UPDATE_REQUIRED + UPDATE_STARTED});
    await writeFile(join(steamFolder, 'steamapps', 'appmanifest_101.acf'), '"AppState" { "name');
    await installGame(steamFolder, '102');

    const listing = await list();

    expect(listing?.installedGames.map(game => game.storeGameId)).toEqual(['102']);
    expect(listing?.undecidedGameIds.toSorted()).toEqual(['100', '101', '200']);
    expect(logWarning).toHaveBeenCalledOnce();
  });

  it.each(['..', '../..', String.raw`..\..`, 'C:', '.'])(
    'does not trust a manifest that installs the game in "%s"',
    async folderName => {
      await writeLibraryFolders({[steamFolder]: ['100']});
      await mkdir(join(steamFolder, 'steamapps', 'common'));
      await writeManifest(steamFolder, '100', {folderName: folderName.replaceAll('\\', '\\\\')});

      await expect(list()).resolves.toEqual({installedGames: [], undecidedGameIds: ['100']});
    },
  );

  it('answers nothing without Steam or when its library list cannot be read', async () => {
    await expect(
      new FileSystemSteamLibrary(() => Promise.resolve(undefined)).list(),
    ).resolves.toBeUndefined();
    await expect(list(join(temporaryFolder, 'Nowhere'))).resolves.toBeUndefined();

    await writeFile(join(steamFolder, 'steamapps', 'libraryfolders.vdf'), '"libraryfolders" {');
    await expect(list()).resolves.toBeUndefined();
  });
});
