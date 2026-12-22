import {shell} from 'electron';
import log from 'electron-log/main';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {failure, success, type Result} from '../../../shared/result';
import type {GameLauncher, LocalGameLaunchDetails} from '../../ports/game-launcher';

// Windows answers EACCES when the executable asks for administrator rights.
const ADMINISTRATOR_RIGHTS_REQUIRED = 'EACCES';

type LaunchResult = Result<undefined, 'launchFailed'>;

function hasErrorCode(error: unknown, code: string): boolean {
  return error instanceof Error && 'code' in error && error.code === code;
}

export class DetachedProcessGameLauncher implements GameLauncher<LocalGameLaunchDetails> {
  constructor(private readonly platform: NodeJS.Platform = process.platform) {}

  async launch({executablePath, gameFolderPath}: LocalGameLaunchDetails): Promise<LaunchResult> {
    // Many games load their files relative to the working folder, so they start from their own.
    const gameProcess = spawn(executablePath, [], {
      cwd: gameFolderPath,
      detached: true,
      stdio: 'ignore',
    });
    try {
      await once(gameProcess, 'spawn');
    } catch (error) {
      if (this.platform === 'win32' && hasErrorCode(error, ADMINISTRATOR_RIGHTS_REQUIRED)) {
        return this.launchThroughShell(executablePath);
      }
      log.warn(`Could not launch ${executablePath}`, error);
      return failure('launchFailed');
    }
    gameProcess.unref();
    return success(undefined);
  }

  // The shell opens the executable like a double click in File Explorer, so Windows can ask for permission.
  private async launchThroughShell(executablePath: string): Promise<LaunchResult> {
    const errorMessage = await shell.openPath(executablePath);
    if (errorMessage !== '') {
      log.warn(`Could not launch ${executablePath} through the shell: ${errorMessage}`);
      return failure('launchFailed');
    }
    return success(undefined);
  }
}
