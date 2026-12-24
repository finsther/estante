import {app} from 'electron';
import electronUpdater, {type AppUpdater, type ProgressInfo} from 'electron-updater';
import type {ApplicationUpdater} from '../../ports/application-updater';

export function configureUpdater(updater: AppUpdater): AppUpdater {
  updater.autoDownload = false;
  updater.logger = null;
  // Otherwise every request would carry an id of this installation, meant for gradual releases.
  updater.requestHeaders = {'x-user-staging-id': ''};
  return updater;
}

export class ElectronApplicationUpdater implements ApplicationUpdater {
  private configuredUpdater: AppUpdater | undefined;

  isAvailable(): boolean {
    return app.isPackaged && process.platform === 'win32';
  }

  async findNewVersion(): Promise<string | undefined> {
    const result = await this.updater().checkForUpdates();
    return result?.isUpdateAvailable === true ? result.updateInfo.version : undefined;
  }

  async downloadNewVersion(onProgress: (percentage: number) => void): Promise<void> {
    const updater = this.updater();
    const showProgress = ({percent}: ProgressInfo): void => {
      onProgress(percent);
    };
    updater.on('download-progress', showProgress);
    try {
      await updater.downloadUpdate();
    } finally {
      updater.off('download-progress', showProgress);
    }
  }

  restartAndInstall(): void {
    const isSilent = true;
    const opensAfterInstalling = true;
    this.updater().quitAndInstall(isSilent, opensAfterInstalling);
  }

  // Reading autoUpdater creates it, which fails outside the installed app.
  private updater(): AppUpdater {
    this.configuredUpdater ??= configureUpdater(electronUpdater.autoUpdater);
    return this.configuredUpdater;
  }
}
