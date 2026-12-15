import type {Result} from '../../shared/result';

export interface GameLaunchDetails {
  readonly executablePath: string;
  readonly gameFolderPath: string;
}

export interface GameLauncher {
  launch(details: GameLaunchDetails): Promise<Result<undefined, 'launchFailed'>>;
}
