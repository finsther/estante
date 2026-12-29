import type {OnlineStore} from '../../shared/model/game';
import type {Result} from '../../shared/result';

export interface LocalGameLaunchDetails {
  readonly store: 'local';
  readonly executablePath: string;
  // Empty when the user wrote none.
  readonly launchArguments: string;
  readonly gameFolderPath: string;
}

export interface StoreGameLaunchDetails {
  readonly store: OnlineStore;
  readonly storeGameId: string;
  readonly gameFolderPath: string;
}

export type GameLaunchDetails = LocalGameLaunchDetails | StoreGameLaunchDetails;

export interface GameLauncher<Details extends GameLaunchDetails> {
  launch(details: Details): Promise<Result<undefined, 'launchFailed'>>;
}

export type StoreGameLauncher = GameLauncher<StoreGameLaunchDetails>;

// Each store opens its games in its own way.
export interface GameLaunchers extends Readonly<Record<OnlineStore, StoreGameLauncher>> {
  readonly local: GameLauncher<LocalGameLaunchDetails>;
}
