import type {ApplicationUpdate} from '../../shared/model/application-update';
import {failure, success, type Result} from '../../shared/result';
import type {ApplicationUpdater} from '../ports/application-updater';

export interface ApplicationUpdateEvents {
  applicationUpdateChanged(update: ApplicationUpdate): void;
}

export interface ApplicationUpdatesDependencies {
  readonly updater: ApplicationUpdater;
  readonly events: ApplicationUpdateEvents;
  readonly updateFailed: (error: unknown) => void;
  readonly isAnyGameRunning: () => boolean;
}

export class ApplicationUpdates {
  private update: ApplicationUpdate;

  constructor(private readonly dependencies: ApplicationUpdatesDependencies) {
    this.update = {status: dependencies.updater.isAvailable() ? 'upToDate' : 'unavailable'};
  }

  current(): ApplicationUpdate {
    return this.update;
  }

  async check(): Promise<void> {
    if (this.update.status !== 'upToDate' && this.update.status !== 'failed') {
      return;
    }
    const {updater, updateFailed} = this.dependencies;
    this.change({status: 'checking'});
    try {
      const version = await updater.findNewVersion();
      if (version === undefined) {
        this.change({status: 'upToDate'});
        return;
      }
      this.change({status: 'downloading', version, percentage: 0});
      await updater.downloadNewVersion(progress => {
        this.showProgress(version, Math.floor(progress));
      });
      this.change({status: 'ready', version});
    } catch (error) {
      updateFailed(error);
      this.change({status: 'failed'});
    }
  }

  // Restarting stops following the games that are open, which would cut their playtime short.
  install(): Result<undefined, 'gameRunning'> {
    if (this.dependencies.isAnyGameRunning()) {
      return failure('gameRunning');
    }
    if (this.update.status === 'ready') {
      this.dependencies.updater.restartAndInstall();
    }
    return success(undefined);
  }

  // The download reports progress many times a second, but only whole percentages are shown.
  private showProgress(version: string, percentage: number): void {
    if (this.update.status === 'downloading' && this.update.percentage !== percentage) {
      this.change({status: 'downloading', version, percentage});
    }
  }

  private change(update: ApplicationUpdate): void {
    this.update = update;
    this.dependencies.events.applicationUpdateChanged(update);
  }
}
