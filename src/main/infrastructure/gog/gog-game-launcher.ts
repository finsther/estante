import log from 'electron-log/main';
import {access} from 'node:fs/promises';
import {win32} from 'node:path';
import {failure, type Result} from '../../../shared/result';
import type {StoreGameLaunchDetails, StoreGameLauncher} from '../../ports/game-launcher';
import {startDetachedProcess, type ProcessStart} from '../process/start-detached-process';
import type {GogRegistry} from './gog-registry';

async function isFound(path: string): Promise<boolean> {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

// GOG's games also run without GOG Galaxy, which adds cloud saves and achievements when it is installed.
export class GogGameLauncher implements StoreGameLauncher {
  constructor(
    private readonly gogRegistry: GogRegistry | undefined,
    private readonly startProcess: typeof startDetachedProcess = startDetachedProcess,
  ) {}

  async launch(launchDetails: StoreGameLaunchDetails): Promise<Result<undefined, 'launchFailed'>> {
    const processStart =
      (await this.startThroughGalaxy(launchDetails)) ??
      this.gogRegistry?.findStartCommand(launchDetails.storeGameId);
    if (processStart === undefined) {
      log.warn(`GOG does not tell how to open game ${launchDetails.storeGameId}`);
      return failure('launchFailed');
    }
    return this.startProcess(processStart);
  }

  // The same command as the shortcuts GOG Galaxy creates.
  private async startThroughGalaxy({
    storeGameId,
    gameFolderPath,
  }: StoreGameLaunchDetails): Promise<ProcessStart | undefined> {
    const galaxyPath = this.gogRegistry?.findGalaxyPath();
    if (galaxyPath === undefined || !(await isFound(galaxyPath))) {
      return undefined;
    }
    return {
      executablePath: galaxyPath,
      workingFolderPath: win32.dirname(galaxyPath),
      commandLineArguments: `/command=runGame /gameId=${storeGameId} /path="${gameFolderPath}"`,
    };
  }
}
