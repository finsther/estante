import {app, shell} from 'electron';
import log from 'electron-log/main';
import {failure, success, type Result} from '../../../shared/result';
import type {GameLauncher, SteamGameLaunchDetails} from '../../ports/game-launcher';

const STEAM_PROTOCOL = 'steam://';
const APP_ID = /^[1-9]\d{0,9}$/u;
const MAXIMUM_APP_ID = 2 ** 32 - 1;

function isAppId(appId: string): boolean {
  return APP_ID.test(appId) && Number(appId) <= MAXIMUM_APP_ID;
}

// Steam opens itself when it is closed, updates the game when needed and then starts it.
export class SteamProtocolGameLauncher implements GameLauncher<SteamGameLaunchDetails> {
  async launch({appId}: SteamGameLaunchDetails): Promise<Result<undefined, 'launchFailed'>> {
    // The address goes to the operating system, so nothing but a number may be part of it.
    if (!isAppId(appId)) {
      log.warn('Refused to open a Steam game whose app id is not a number');
      return failure('launchFailed');
    }
    // Without Steam, Windows would offer to look for an app in its store instead of failing.
    if (app.getApplicationNameForProtocol(STEAM_PROTOCOL) === '') {
      log.warn('No program opens Steam addresses');
      return failure('launchFailed');
    }
    try {
      await shell.openExternal(`${STEAM_PROTOCOL}rungameid/${appId}`);
      return success(undefined);
    } catch (error) {
      log.warn(`Steam could not open app ${appId}`, error instanceof Error ? error.message : error);
      return failure('launchFailed');
    }
  }
}
