import log from 'electron-log/main';
import {win32} from 'node:path';

const STEAM_REGISTRY_KEY = String.raw`Software\Valve\Steam`;
const STEAM_FOLDER_VALUE = 'SteamPath';

type ReadRegistryText = (subKeyPath: string, valueName: string) => string | undefined;

async function readWindowsRegistryText(
  subKeyPath: string,
  valueName: string,
): Promise<string | undefined> {
  const windowsRegistry = await import('./windows-registry');
  return windowsRegistry.readCurrentUserRegistryText(subKeyPath, valueName);
}

export interface SteamFolderSearch {
  readonly platform: NodeJS.Platform;
  readonly programFilesPath: string | undefined;
  readonly readRegistryText: (
    ...parameters: Parameters<ReadRegistryText>
  ) => Promise<string | undefined>;
}

const defaultSearch: SteamFolderSearch = {
  platform: process.platform,
  programFilesPath: process.env['ProgramFiles(x86)'],
  readRegistryText: readWindowsRegistryText,
};

// Steam writes where it is installed in the registry; without it, the folder its installer proposes is tried.
export async function findSteamFolder({
  platform,
  programFilesPath,
  readRegistryText,
}: SteamFolderSearch = defaultSearch): Promise<string | undefined> {
  if (platform !== 'win32') {
    return undefined;
  }
  try {
    const steamFolderPath = await readRegistryText(STEAM_REGISTRY_KEY, STEAM_FOLDER_VALUE);
    if (steamFolderPath !== undefined && steamFolderPath !== '') {
      return win32.normalize(steamFolderPath);
    }
  } catch (error) {
    log.warn('The registry could not be read', error instanceof Error ? error.message : error);
  }
  return programFilesPath === undefined ? undefined : win32.join(programFilesPath, 'Steam');
}
