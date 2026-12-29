import {dirname} from 'node:path';
import type {Result} from '../../../shared/result';
import type {GameLauncher, LocalGameLaunchDetails} from '../../ports/game-launcher';
import {startDetachedProcess} from './start-detached-process';

export class DetachedProcessGameLauncher implements GameLauncher<LocalGameLaunchDetails> {
  constructor(private readonly platform: NodeJS.Platform = process.platform) {}

  launch({
    executablePath,
    launchArguments,
  }: LocalGameLaunchDetails): Promise<Result<undefined, 'launchFailed'>> {
    // Many games load their files relative to the working folder, so they start where a double click would.
    return startDetachedProcess(
      {
        executablePath,
        workingFolderPath: dirname(executablePath),
        commandLineArguments: launchArguments,
      },
      this.platform,
    );
  }
}
