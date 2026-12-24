import {stat} from 'node:fs/promises';
import {parse} from 'node:path';

async function isFolder(path: string): Promise<boolean> {
  try {
    return (await stat(path)).isDirectory();
  } catch {
    return false;
  }
}

export type InstalledFolderState = 'present' | 'missing' | 'driveNotConnected';

// A game on a drive that is not connected is still installed, unlike one whose folder was deleted.
export async function readInstalledFolderState(folderPath: string): Promise<InstalledFolderState> {
  if (await isFolder(folderPath)) {
    return 'present';
  }
  return (await isFolder(parse(folderPath).root)) ? 'missing' : 'driveNotConnected';
}
