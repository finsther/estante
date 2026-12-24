import log from 'electron-log/main';
import {readdir, readFile} from 'node:fs/promises';
import {extname, join, normalize} from 'node:path';
import {z} from 'zod';
import {isEpicGame} from '../../domain/is-epic-game';
import type {
  InstalledStoreGame,
  StoreLibrary,
  StoreLibraryListing,
} from '../../ports/store-library';
import {readInstalledFolderState} from '../system/installed-folder-state';

const MANIFEST_EXTENSION = '.item';

const manifestSchema = z.object({
  AppName: z.string().min(1),
  CatalogNamespace: z.string().min(1),
  CatalogItemId: z.string().min(1),
  DisplayName: z.string().min(1),
  InstallLocation: z.string().min(1),
  AppCategories: z.array(z.string()).default([]),
  CompatibleApps: z.array(z.string()).default([]),
  bIsIncompleteInstall: z.boolean().default(false),
});

type EpicManifest = z.infer<typeof manifestSchema>;

// The three names Epic puts together in the address of the shortcuts it creates.
function storeGameIdOf(manifest: EpicManifest): string {
  return [manifest.CatalogNamespace, manifest.CatalogItemId, manifest.AppName].join(':');
}

export class FileSystemEpicLibrary implements StoreLibrary {
  constructor(private readonly manifestsFolderPath: string | undefined) {}

  async list(): Promise<StoreLibraryListing | undefined> {
    if (this.manifestsFolderPath === undefined) {
      return undefined;
    }
    let fileNames: string[];
    try {
      fileNames = await readdir(this.manifestsFolderPath);
    } catch {
      return undefined;
    }

    const installedGames: InstalledStoreGame[] = [];
    const undecidedGameIds: string[] = [];
    for (const fileName of fileNames) {
      if (extname(fileName).toLowerCase() !== MANIFEST_EXTENSION) {
        continue;
      }
      const manifest = await this.readManifest(join(this.manifestsFolderPath, fileName));
      if (
        manifest === undefined ||
        !isEpicGame({
          appName: manifest.AppName,
          categories: manifest.AppCategories,
          compatibleApps: manifest.CompatibleApps,
        })
      ) {
        continue;
      }
      const storeGameId = storeGameIdOf(manifest);
      const gameFolderPath = normalize(manifest.InstallLocation);
      const folderState = await readInstalledFolderState(gameFolderPath);
      if (manifest.bIsIncompleteInstall || folderState === 'driveNotConnected') {
        undecidedGameIds.push(storeGameId);
      } else if (folderState === 'present') {
        installedGames.push({storeGameId, name: manifest.DisplayName, gameFolderPath});
      }
    }
    return {installedGames, undecidedGameIds};
  }

  private async readManifest(manifestPath: string): Promise<EpicManifest | undefined> {
    try {
      return manifestSchema.parse(JSON.parse(await readFile(manifestPath, 'utf8')));
    } catch (error) {
      log.warn(
        'An Epic Games manifest could not be read',
        error instanceof Error ? error.message : error,
      );
      return undefined;
    }
  }
}
