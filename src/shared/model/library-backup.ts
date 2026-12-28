import {z} from 'zod';

export const libraryBackupSchema = z.object({
  savedAt: z.date(),
  gameCount: z.int().nonnegative(),
});

export type LibraryBackup = z.infer<typeof libraryBackupSchema>;
