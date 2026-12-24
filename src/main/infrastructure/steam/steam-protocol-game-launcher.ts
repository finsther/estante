import log from 'electron-log/main';
import {failure, type Result} from '../../../shared/result';
import type {StoreGameLaunchDetails, StoreGameLauncher} from '../../ports/game-launcher';
import {openStoreAddress} from '../shell/open-store-address';

const APP_ID = /^[1-9]\d{0,9}$/u;
const MAXIMUM_APP_ID = 2 ** 32 - 1;

function isAppId(appId: string): boolean {
  return APP_ID.test(appId) && Number(appId) <= MAXIMUM_APP_ID;
}

// Steam opens itself when it is closed, updates the game when needed and then starts it.
export class SteamProtocolGameLauncher implements StoreGameLauncher {
  async launch({storeGameId}: StoreGameLaunchDetails): Promise<Result<undefined, 'launchFailed'>> {
    // The address goes to the operating system, so nothing but a number may be part of it.
    if (!isAppId(storeGameId)) {
      log.warn('Refused to open a Steam game whose app id is not a number');
      return failure('launchFailed');
    }
    return openStoreAddress('steam://', `rungameid/${storeGameId}`);
  }
}
