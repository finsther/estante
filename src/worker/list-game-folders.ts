import type {Dirent} from 'node:fs';
import {readdir, stat} from 'node:fs/promises';
import {join, relative} from 'node:path';
import type {GameFolderListing, LibraryFolderListing} from '../shared/worker-protocol';

const MAXIMUM_SEARCH_DEPTH = 4;
const EXECUTABLE_EXTENSION = /\.exe$/i;

type Executable = GameFolderListing['executables'][number];

async function readDirectory(directoryPath: string): Promise<Dirent[]> {
  try {
    return await readdir(directoryPath, {withFileTypes: true});
  } catch {
    return [];
  }
}

// Windows keeps some files from being read, such as one an antivirus holds; the rest of the folder still counts.
async function readSize(filePath: string): Promise<number | undefined> {
  try {
    return (await stat(filePath)).size;
  } catch {
    return undefined;
  }
}

async function findExecutables(
  gameFolderPath: string,
  directoryPath: string,
  depth: number,
): Promise<Executable[]> {
  const entries = await readDirectory(directoryPath);
  const executables = await Promise.all(
    entries.map(async (entry): Promise<Executable[]> => {
      const entryPath = join(directoryPath, entry.name);
      if (entry.isDirectory() && depth < MAXIMUM_SEARCH_DEPTH) {
        return findExecutables(gameFolderPath, entryPath, depth + 1);
      }
      if (entry.isFile() && EXECUTABLE_EXTENSION.test(entry.name)) {
        const sizeInBytes = await readSize(entryPath);
        if (sizeInBytes === undefined) {
          return [];
        }
        return [
          {
            relativePath: relative(gameFolderPath, entryPath),
            absolutePath: entryPath,
            sizeInBytes,
          },
        ];
      }
      return [];
    }),
  );
  return executables.flat();
}

export async function listGameFolders(
  libraryFolderPath: string,
  onProgress: (scannedFolderCount: number, totalFolderCount: number) => void,
): Promise<LibraryFolderListing> {
  let entries: Dirent[];
  try {
    entries = await readdir(libraryFolderPath, {withFileTypes: true});
  } catch {
    return {isFound: false};
  }

  const gameFolderEntries = entries.filter(entry => entry.isDirectory());
  const gameFolders: GameFolderListing[] = [];
  onProgress(0, gameFolderEntries.length);
  for (const [index, entry] of gameFolderEntries.entries()) {
    const gameFolderPath = join(libraryFolderPath, entry.name);
    gameFolders.push({
      name: entry.name,
      path: gameFolderPath,
      executables: await findExecutables(gameFolderPath, gameFolderPath, 1),
    });
    onProgress(index + 1, gameFolderEntries.length);
  }
  return {isFound: true, gameFolders};
}
