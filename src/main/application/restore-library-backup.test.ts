import {beforeEach, describe, expect, it, vi} from 'vitest';
import type {LibraryBackups} from '../ports/library-backups';
import {restoreLibraryBackup} from './restore-library-backup';

const restoredAt = new Date('2026-12-28T12:00:00Z');
const restore = vi.fn<LibraryBackups['restore']>();
const libraryRestored = vi.fn();
const runningGameIds = vi.fn<() => number[]>();
const stop = vi.fn();
const dependencies = {
  backups: {restore, save: vi.fn(), read: vi.fn()},
  playtime: {runningGameIds, stop},
  libraryRestored,
  clock: () => restoredAt,
};

describe('restoreLibraryBackup', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    restore.mockResolvedValue({ok: true, value: undefined});
    runningGameIds.mockReturnValue([]);
  });

  it('forgets the games about to open and tells when the library is another one', async () => {
    await expect(restoreLibraryBackup(dependencies, 'copy.estante')).resolves.toEqual({
      ok: true,
      value: undefined,
    });
    expect(stop).toHaveBeenCalledBefore(restore);
    expect(restore).toHaveBeenCalledWith('copy.estante', restoredAt);
    expect(libraryRestored).toHaveBeenCalledOnce();
  });

  it('waits until no game is running, so its session is not lost', async () => {
    runningGameIds.mockReturnValue([7]);
    await expect(restoreLibraryBackup(dependencies, 'copy.estante')).resolves.toEqual({
      ok: false,
      error: {code: 'gameRunning'},
    });
    expect(stop).not.toHaveBeenCalled();
    expect(restore).not.toHaveBeenCalled();
  });

  it('keeps the library as it is when the backup cannot be used', async () => {
    restore.mockResolvedValue({ok: false, error: {code: 'invalidBackup'}});
    await expect(restoreLibraryBackup(dependencies, 'copy.estante')).resolves.toMatchObject({
      ok: false,
    });
    expect(libraryRestored).not.toHaveBeenCalled();
  });
});
