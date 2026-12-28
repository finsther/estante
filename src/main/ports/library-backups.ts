import type {LibraryBackup} from '../../shared/model/library-backup';
import type {Result} from '../../shared/result';

export type UnusableBackup = 'invalidBackup' | 'newerBackup';

export interface LibraryBackups {
  save(filePath: string, savedAt: Date): Promise<void>;
  read(filePath: string): Result<LibraryBackup, UnusableBackup>;
  restore(filePath: string, restoredAt: Date): Promise<Result<undefined, UnusableBackup>>;
}
