import type {Result} from '../../../shared/result';
import type {GameLauncher, LocalGameLaunchDetails} from '../../ports/game-launcher';
import {startDetachedProcess} from './start-detached-process';

export class DetachedProcessGameLauncher implements GameLauncher<LocalGameLaunchDetails> {
  constructor(private readonly platform: NodeJS.Platform = process.platform) {}

  launch({
    executablePath,
    launchArguments,
    gameFolderPath,
  }: LocalGameLaunchDetails): Promise<Result<undefined, 'launchFailed'>> {
    // Many games load their files relative to the working folder, so they start from their own.
    return startDetachedProcess(
      {
        executablePath,
        workingFolderPath: gameFolderPath,
        commandLineArguments: launchArguments,
      },
      this.platform,
    );
  }
}
