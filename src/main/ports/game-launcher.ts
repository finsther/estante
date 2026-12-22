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

export interface GameLauncher<Details extends GameLaunchDetails> {
  launch(details: Details): Promise<Result<undefined, 'launchFailed'>>;
}

// Each store opens its games in its own way.
export interface GameLaunchers {
  readonly local: GameLauncher<LocalGameLaunchDetails>;
  readonly steam: GameLauncher<SteamGameLaunchDetails>;
}
