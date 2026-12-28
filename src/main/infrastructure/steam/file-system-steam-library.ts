import log from 'electron-log/main';
import {readdir, readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {z} from 'zod';
import {isSteamTool} from '../../domain/is-steam-tool';
import type {
  InstalledStoreGame,
  StoreLibrary,
  StoreLibraryListing,
} from '../../ports/store-library';
import {parseKeyValues} from './parse-key-values';

const APPS_FOLDER = 'steamapps';
const MANIFEST_FILE_NAME = /^appmanifest_(?<appId>\d+)\.acf$/u;
const FULLY_INSTALLED_FLAG = 4;

const libraryFoldersSchema = z.object({
  libraryfolders: z.record(
    z.string(),
    z.object({path: z.string().min(1), apps: z.record(z.string(), z.unknown()).catch({})}),
  ),
});

const manifestSchema = z.object({
  appstate: z.object({
    name: z.string().min(1),
    stateflags: z.coerce.number().int().nonnegative(),
    // A path instead of a name could point outside the library, and so at programs that are not the game.
    installdir: z
      .string()
      .regex(/^[^\\/:]+$/u)
      .refine(folderName => !/^\.+$/u.test(folderName)),
  }),
});

interface SteamLibraryFolder {
  readonly path: string;
  readonly appIds: readonly string[];
}

function messageOf(error: unknown): unknown {
  return error instanceof Error ? error.message : error;
}

async function folderNamesIn(folderPath: string): Promise<Set<string>> {
  try {
    return new Set((await readdir(folderPath)).map(name => name.toLowerCase()));
  } catch {
    return new Set();
  }
}

export class FileSystemSteamLibrary implements StoreLibrary {
  constructor(private readonly findSteamFolder: () => Promise<string | undefined>) {}

  async list(): Promise<StoreLibraryListing | undefined> {
    const steamFolderPath = await this.findSteamFolder();
    if (steamFolderPath === undefined) {
      return undefined;
    }
    const libraryFolders = await this.readLibraryFolders(steamFolderPath);
    if (libraryFolders === undefined) {
      return undefined;
    }
    const listings = await Promise.all(
      libraryFolders.map(libraryFolder => this.listLibraryFolder(libraryFolder)),
    );
    return {
      installedGames: listings.flatMap(listing => listing.installedGames),
      undecidedGameIds: listings.flatMap(listing => listing.undecidedGameIds),
    };
  }

  private async readLibraryFolders(
    steamFolderPath: string,
  ): Promise<SteamLibraryFolder[] | undefined> {
    let source: string;
    try {
      source = await readFile(join(steamFolderPath, APPS_FOLDER, 'libraryfolders.vdf'), 'utf8');
    } catch {
      return undefined;
    }
    try {
      const {libraryfolders} = libraryFoldersSchema.parse(parseKeyValues(source));
      return Object.values(libraryfolders).map(({path, apps}) => ({
        path,
        appIds: Object.keys(apps),
      }));
    } catch (error) {
      log.warn("Steam's library list could not be read", messageOf(error));
      return undefined;
    }
  }

  private async listLibraryFolder({
    path,
    appIds,
  }: SteamLibraryFolder): Promise<StoreLibraryListing> {
    const appsFolderPath = join(path, APPS_FOLDER);
    let fileNames: string[];
    try {
      fileNames = await readdir(appsFolderPath);
    } catch {
      return {installedGames: [], undecidedGameIds: appIds};
    }

    const gamesFolderPath = join(appsFolderPath, 'common');
    const gameFolderNames = await folderNamesIn(gamesFolderPath);
    const installedGames: InstalledStoreGame[] = [];
    const undecidedGameIds: string[] = [];
    for (const fileName of fileNames) {
      const appId = MANIFEST_FILE_NAME.exec(fileName)?.groups?.appId;
      if (appId === undefined) {
        continue;
      }
      const manifest = await this.readManifest(join(appsFolderPath, fileName), appId);
      if (manifest === undefined || (manifest.stateflags & FULLY_INSTALLED_FLAG) === 0) {
        undecidedGameIds.push(appId);
      } else if (
        !isSteamTool(appId, manifest.name) &&
        gameFolderNames.has(manifest.installdir.toLowerCase())
      ) {
        installedGames.push({
          storeGameId: appId,
          name: manifest.name,
          gameFolderPath: join(gamesFolderPath, manifest.installdir),
        });
      }
    }
    return {installedGames, undecidedGameIds};
  }

  private async readManifest(
    manifestPath: string,
    appId: string,
  ): Promise<z.infer<typeof manifestSchema>['appstate'] | undefined> {
    try {
      return manifestSchema.parse(parseKeyValues(await readFile(manifestPath, 'utf8'))).appstate;
    } catch (error) {
      log.warn(`The Steam manifest of app ${appId} could not be read`, messageOf(error));
      return undefined;
    }
  }
}
