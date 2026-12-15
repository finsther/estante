import log from 'electron-log/main';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {failure, success, type Result} from '../../../shared/result';
import type {GameLaunchDetails, GameLauncher} from '../../ports/game-launcher';

export class DetachedProcessGameLauncher implements GameLauncher {
  async launch({
    executablePath,
    gameFolderPath,
  }: GameLaunchDetails): Promise<Result<undefined, 'launchFailed'>> {
    // Many games load their files relative to the working folder, so they start from their own.
    const gameProcess = spawn(executablePath, [], {
      cwd: gameFolderPath,
      detached: true,
      stdio: 'ignore',
    });
    try {
      await once(gameProcess, 'spawn');
    } catch (error) {
      log.warn(`Could not launch ${executablePath}`, error);
      return failure('launchFailed');
    }
    gameProcess.unref();
    return success(undefined);
  }
}
