import {_electron as electron, type ElectronApplication} from '@playwright/test';
import {mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

export async function launchEstante(): Promise<ElectronApplication> {
  const userDataPath = await mkdtemp(join(tmpdir(), 'estante-user-data-'));
  return electron.launch({args: ['.', `--user-data-dir=${userDataPath}`]});
}

export async function chooseFolderInNextDialog(
  application: ElectronApplication,
  folderPath: string,
): Promise<void> {
  await application.evaluate(({dialog}, selectedFolderPath) => {
    dialog.showOpenDialog = () =>
      Promise.resolve({canceled: false, filePaths: [selectedFolderPath]});
  }, folderPath);
}
