import {failure, type Result} from '../../shared/result';
import type {Clock} from '../ports/clock';
import type {LibraryBackups, UnusableBackup} from '../ports/library-backups';
import type {PlaytimeTracker} from './playtime-tracker';

export interface RestoreLibraryBackupDependencies {
  readonly backups: LibraryBackups;
  readonly playtime: Pick<PlaytimeTracker, 'runningGameIds' | 'stop'> | undefined;
  readonly libraryRestored: () => void;
  readonly clock: Clock;
}

export async function restoreLibraryBackup(
  {backups, playtime, libraryRestored, clock}: RestoreLibraryBackupDependencies,
  filePath: string,
): Promise<Result<undefined, UnusableBackup | 'gameRunning'>> {
  if (playtime !== undefined && playtime.runningGameIds().length > 0) {
    return failure('gameRunning');
  }
  // A game that was launched but has not opened yet belongs to the library that is about to go.
  playtime?.stop();
  const result = await backups.restore(filePath, clock());
  if (result.ok) {
    libraryRestored();
  }
  return result;
}
