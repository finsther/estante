import {z} from 'zod';

export const libraryFolderSchema = z.object({
  id: z.number().int().positive(),
  path: z.string(),
  addedAt: z.date(),
  lastScannedAt: z.date().nullable(),
  isFound: z.boolean(),
  gameCount: z.number().int().nonnegative(),
});

export type LibraryFolder = z.infer<typeof libraryFolderSchema>;

export const libraryScanProgressSchema = z.object({
  libraryFolderId: z.number().int().positive(),
  scannedFolderCount: z.number().int().nonnegative(),
  totalFolderCount: z.number().int().nonnegative(),
});

export type LibraryScanProgress = z.infer<typeof libraryScanProgressSchema>;
