import log from 'electron-log/main';
import {join} from 'node:path';

export function configureLogging(userDataPath: string): void {
  log.transports.file.resolvePathFn = () => join(userDataPath, 'logs', 'main.log');
  log.errorHandler.startCatching();
}
