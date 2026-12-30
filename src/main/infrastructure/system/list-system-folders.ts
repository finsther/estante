import {app} from 'electron';

const folderNames = ['desktop', 'documents', 'downloads', 'appData'] as const;

function findFolder(name: (typeof folderNames)[number]): string | undefined {
  try {
    return app.getPath(name);
  } catch {
    // Windows cannot always find a folder the user moved to a drive that is now missing.
    return undefined;
  }
}

export function listSystemFolders(): string[] {
  return [
    ...folderNames.map(findFolder),
    process.env.ProgramFiles,
    process.env['ProgramFiles(x86)'],
  ].filter(folderPath => folderPath !== undefined);
}
