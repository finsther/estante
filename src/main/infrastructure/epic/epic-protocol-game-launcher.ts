import type {Result} from '../../../shared/result';
import type {StoreGameLaunchDetails, StoreGameLauncher} from '../../ports/game-launcher';
import {openStoreAddress} from '../shell/open-store-address';

// The same address as the shortcuts Epic creates: it opens itself when it is closed and then starts the game.
export class EpicProtocolGameLauncher implements StoreGameLauncher {
  launch({storeGameId}: StoreGameLaunchDetails): Promise<Result<undefined, 'launchFailed'>> {
    return openStoreAddress(
      'com.epicgames.launcher://',
      `apps/${encodeURIComponent(storeGameId)}?action=launch&silent=true`,
    );
  }
}
