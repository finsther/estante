import {_electron as electron, type ElectronApplication} from '@playwright/test';
import {mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

export async function launchEstante(): Promise<ElectronApplication> {
  const userDataPath = await mkdtemp(join(tmpdir(), 'estante-user-data-'));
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
