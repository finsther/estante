import type {Result} from '../../shared/result';

export interface LocalGameLaunchDetails {
  readonly store: 'local';
  readonly executablePath: string;
  readonly gameFolderPath: string;
}

export interface SteamGameLaunchDetails {
  readonly store: 'steam';
  readonly appId: string;
  readonly gameFolderPath: string;
}

export type GameLaunchDetails = LocalGameLaunchDetails | SteamGameLaunchDetails;

export interface GameLauncher {
  launch(details: LocalGameLaunchDetails): Promise<Result<undefined, 'launchFailed'>>;
}
