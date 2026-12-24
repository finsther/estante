import {app, shell} from 'electron';
import log from 'electron-log/main';
import {failure, success, type Result} from '../../../shared/result';

// The protocol is the start of the address, such as steam://, and names the program that opens it.
export async function openStoreAddress(
  protocol: string,
  path: string,
): Promise<Result<undefined, 'launchFailed'>> {
  // Without the store, Windows would offer to look for an app in its own one instead of failing.
  if (app.getApplicationNameForProtocol(protocol) === '') {
    log.warn(`No program opens ${protocol} addresses`);
    return failure('launchFailed');
  }
  try {
    await shell.openExternal(`${protocol}${path}`);
    return success(undefined);
  } catch (error) {
    log.warn(
      `The address ${protocol}${path} could not be opened`,
      error instanceof Error ? error.message : error,
    );
    return failure('launchFailed');
  }
}
