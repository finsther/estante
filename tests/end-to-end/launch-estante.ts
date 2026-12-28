import {_electron as electron, type ElectronApplication} from '@playwright/test';
import {mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

export function createUserDataFolder(): Promise<string> {
  return mkdtemp(join(tmpdir(), 'estante-user-data-'));
}

// Nothing listens there, so every request the main process makes fails as it does offline.
const UNREACHABLE_PROXY = 'http://127.0.0.1:9';
const NO_FOLDER = '';
const MISSING_REGISTRY_KEY = String.raw`SOFTWARE\EstanteMissing`;

interface TestComputer {
  readonly steamFolderPath?: string;
  readonly epicManifestsFolderPath?: string;
  readonly systemLocale?: string;
}

// Without stores of its own, a test must not see the games of the computer it runs on.
export async function launchEstante(
  userDataPath?: string,
  {
    steamFolderPath = NO_FOLDER,
    epicManifestsFolderPath = NO_FOLDER,
    systemLocale = 'es-MX',
  }: TestComputer = {},
): Promise<ElectronApplication> {
  userDataPath ??= await createUserDataFolder();
  return electron.launch({
    args: ['.', `--user-data-dir=${userDataPath}`],
    env: {
      ...process.env,
      ESTANTE_SYSTEM_LOCALE: systemLocale,
      ESTANTE_STEAM_FOLDER: steamFolderPath,
      ESTANTE_EPIC_MANIFESTS_FOLDER: epicManifestsFolderPath,
      ESTANTE_GOG_GAMES_KEY: MISSING_REGISTRY_KEY,
      HTTPS_PROXY: UNREACHABLE_PROXY,
      https_proxy: UNREACHABLE_PROXY,
    },
  });
}

export async function choosePathInNextDialog(
  application: ElectronApplication,
  selectedPath: string,
): Promise<void> {
  await application.evaluate(({dialog}, chosenPath) => {
    dialog.showOpenDialog = () => Promise.resolve({canceled: false, filePaths: [chosenPath]});
  }, selectedPath);
}

export async function choosePathInNextSaveDialog(
  application: ElectronApplication,
  selectedPath: string,
): Promise<void> {
  await application.evaluate(({dialog}, chosenPath) => {
    dialog.showSaveDialog = () => Promise.resolve({canceled: false, filePath: chosenPath});
  }, selectedPath);
}
