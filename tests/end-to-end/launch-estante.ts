import {_electron as electron, type ElectronApplication} from '@playwright/test';
import {mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

export function createUserDataFolder(): Promise<string> {
  return mkdtemp(join(tmpdir(), 'estante-user-data-'));
}

// Nothing listens there, so every request the main process makes fails as it does offline.
const UNREACHABLE_PROXY = 'http://127.0.0.1:9';
const NO_STEAM_FOLDER = '';

// Without a Steam folder of its own, a test must not see the games of the computer it runs on.
export async function launchEstante(
  userDataPath?: string,
  steamFolderPath = NO_STEAM_FOLDER,
): Promise<ElectronApplication> {
  userDataPath ??= await createUserDataFolder();
  return electron.launch({
    args: ['.', `--user-data-dir=${userDataPath}`],
    env: {
      ...process.env,
      ESTANTE_STEAM_FOLDER: steamFolderPath,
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
