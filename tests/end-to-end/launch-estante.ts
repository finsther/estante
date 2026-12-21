import {_electron as electron, type ElectronApplication} from '@playwright/test';
import {mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

export function createUserDataFolder(): Promise<string> {
  return mkdtemp(join(tmpdir(), 'estante-user-data-'));
}

export async function launchEstante(userDataPath?: string): Promise<ElectronApplication> {
  userDataPath ??= await createUserDataFolder();
  return electron.launch({args: ['.', `--user-data-dir=${userDataPath}`]});
}

export async function choosePathInNextDialog(
  application: ElectronApplication,
  selectedPath: string,
): Promise<void> {
  await application.evaluate(({dialog}, chosenPath) => {
    dialog.showOpenDialog = () => Promise.resolve({canceled: false, filePaths: [chosenPath]});
  }, selectedPath);
}
