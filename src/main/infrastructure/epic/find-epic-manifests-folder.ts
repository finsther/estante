import {join} from 'node:path';

// Epic keeps one file here for each thing it has installed, for every user of the computer.
export function findEpicManifestsFolder(
  platform: NodeJS.Platform = process.platform,
  programDataPath: string | undefined = process.env.ProgramData,
): string | undefined {
  return platform === 'win32' && programDataPath !== undefined
    ? join(programDataPath, 'Epic', 'EpicGamesLauncher', 'Data', 'Manifests')
    : undefined;
}
