import {mkdir, mkdtemp, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {FileSystemEpicLibrary} from './file-system-epic-library';
import {findEpicManifestsFolder} from './find-epic-manifests-folder';

const logWarning = vi.hoisted(() => vi.fn());
vi.mock('electron-log/main', () => ({default: {warn: logWarning}}));

let temporaryFolder: string;
let manifestsFolder: string;

function list(folder: string | undefined = manifestsFolder) {
  return new FileSystemEpicLibrary(folder).list();
}

async function writeManifest(appName: string, changes: object = {}): Promise<string> {
  const gameFolderPath = join(temporaryFolder, appName);
  await writeFile(
    join(manifestsFolder, `${appName}.item`),
    JSON.stringify({
      FormatVersion: 0,
      bIsIncompleteInstall: false,
      AppCategories: ['public', 'games', 'applications'],
      CompatibleApps: [],
      DisplayName: `Juego ${appName}`,
      InstallLocation: gameFolderPath,
      CatalogNamespace: 'namespace',
      CatalogItemId: 'item',
      AppName: appName,
      ...changes,
    }),
  );
  return gameFolderPath;
}

async function installGame(appName: string, changes: object = {}): Promise<string> {
  const gameFolderPath = await writeManifest(appName, changes);
  await mkdir(gameFolderPath, {recursive: true});
  return gameFolderPath;
}

describe('FileSystemEpicLibrary', () => {
  beforeEach(async () => {
    logWarning.mockClear();
    temporaryFolder = await mkdtemp(join(tmpdir(), 'estante-epic-'));
    manifestsFolder = join(temporaryFolder, 'Manifests');
    await mkdir(manifestsFolder);
  });

  afterEach(async () => {
    await rm(temporaryFolder, {recursive: true, force: true});
  });

  it('lists the installed games with the three names that open them', async () => {
    const gameFolderPath = await installGame('Celeste');
    await writeFile(join(manifestsFolder, 'notes.txt'), 'not a manifest');

    await expect(list()).resolves.toEqual({
      installedGames: [
        {storeGameId: 'namespace:item:Celeste', name: 'Juego Celeste', gameFolderPath},
      ],
      undecidedGameIds: [],
    });
  });

  it('leaves out add-ons and games whose folder was deleted', async () => {
    await installGame('Expansion', {AppCategories: ['public', 'addons']});
    await writeManifest('Deleted');

    await expect(list()).resolves.toEqual({installedGames: [], undecidedGameIds: []});
  });

  it('cannot tell about a game that is still downloading', async () => {
    await installGame('Celeste', {bIsIncompleteInstall: true});

    await expect(list()).resolves.toEqual({
      installedGames: [],
      undecidedGameIds: ['namespace:item:Celeste'],
    });
  });

  it('skips a manifest it cannot read and lists the rest', async () => {
    await writeFile(join(manifestsFolder, 'empty.item'), '');
    await writeManifest('Nameless', {DisplayName: ''});
    await installGame('Celeste');

    await expect(list()).resolves.toMatchObject({installedGames: [{name: 'Juego Celeste'}]});
    expect(logWarning).toHaveBeenCalledTimes(2);
  });

  it('finds nothing without Epic Games', async () => {
    await expect(list(join(temporaryFolder, 'missing'))).resolves.toBeUndefined();
    await expect(new FileSystemEpicLibrary(undefined).list()).resolves.toBeUndefined();
  });
});

describe('findEpicManifestsFolder', () => {
  it('looks inside the data every user of Windows shares', () => {
    expect(findEpicManifestsFolder('win32', 'ProgramData')).toBe(
      join('ProgramData', 'Epic', 'EpicGamesLauncher', 'Data', 'Manifests'),
    );
    expect(findEpicManifestsFolder('win32', undefined)).toBeUndefined();
    expect(findEpicManifestsFolder('darwin', 'ProgramData')).toBeUndefined();
  });
});
