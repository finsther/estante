import {beforeEach, describe, expect, it, vi} from 'vitest';
import type {ApplicationUpdate} from '../../shared/model/application-update';
import type {ApplicationUpdater} from '../ports/application-updater';
import {ApplicationUpdates} from './application-updates';

const isAvailable = vi.fn<ApplicationUpdater['isAvailable']>();
const findNewVersion = vi.fn<ApplicationUpdater['findNewVersion']>();
const downloadNewVersion = vi.fn<ApplicationUpdater['downloadNewVersion']>();
const restartAndInstall = vi.fn<ApplicationUpdater['restartAndInstall']>();
const updateFailed = vi.fn();
let isGameRunning: boolean;
let shownUpdates: ApplicationUpdate[];

function createApplicationUpdates(): ApplicationUpdates {
  return new ApplicationUpdates({
    updater: {isAvailable, findNewVersion, downloadNewVersion, restartAndInstall},
    events: {applicationUpdateChanged: update => shownUpdates.push(update)},
    updateFailed,
    isAnyGameRunning: () => isGameRunning,
  });
}

describe('ApplicationUpdates', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    shownUpdates = [];
    isGameRunning = false;
    isAvailable.mockReturnValue(true);
    findNewVersion.mockResolvedValue('0.8.0');
    downloadNewVersion.mockResolvedValue(undefined);
  });

  it('downloads a new version and tells each whole percentage once', async () => {
    downloadNewVersion.mockImplementation(onProgress => {
      for (const progress of [0.4, 41.2, 41.9, 100]) {
        onProgress(progress);
      }
      return Promise.resolve();
    });

    await createApplicationUpdates().check();

    expect(shownUpdates).toEqual([
      {status: 'checking'},
      {status: 'downloading', version: '0.8.0', percentage: 0},
      {status: 'downloading', version: '0.8.0', percentage: 41},
      {status: 'downloading', version: '0.8.0', percentage: 100},
      {status: 'ready', version: '0.8.0'},
    ]);
  });

  it('downloads nothing when this is the latest version', async () => {
    findNewVersion.mockResolvedValue(undefined);
    const updates = createApplicationUpdates();

    await updates.check();

    expect(updates.current()).toEqual({status: 'upToDate'});
    expect(downloadNewVersion).not.toHaveBeenCalled();
  });

  it('never looks for updates where they cannot be installed', async () => {
    isAvailable.mockReturnValue(false);
    const updates = createApplicationUpdates();

    await updates.check();

    expect(updates.current()).toEqual({status: 'unavailable'});
    expect(findNewVersion).not.toHaveBeenCalled();
  });

  it('can try again after a failure', async () => {
    const connectionError = new Error('net::ERR_INTERNET_DISCONNECTED');
    findNewVersion.mockRejectedValueOnce(connectionError);
    const updates = createApplicationUpdates();

    await updates.check();
    expect(updates.current()).toEqual({status: 'failed'});
    expect(updateFailed).toHaveBeenCalledWith(connectionError);

    await updates.check();
    expect(updates.current()).toEqual({status: 'ready', version: '0.8.0'});
  });

  it('checks once at a time and not again once a version is ready', async () => {
    const updates = createApplicationUpdates();

    await Promise.all([updates.check(), updates.check()]);
    await updates.check();

    expect(findNewVersion).toHaveBeenCalledOnce();
  });

  it('restarts only once the new version is ready', async () => {
    const updates = createApplicationUpdates();

    updates.install();
    expect(restartAndInstall).not.toHaveBeenCalled();

    await updates.check();
    updates.install();
    expect(restartAndInstall).toHaveBeenCalledOnce();
  });

  it('does not restart while a game is open', async () => {
    const updates = createApplicationUpdates();
    await updates.check();
    isGameRunning = true;

    expect(updates.install()).toEqual({ok: false, error: {code: 'gameRunning'}});
    expect(restartAndInstall).not.toHaveBeenCalled();
  });
});
