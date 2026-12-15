import {z} from 'zod';

export const workerRequestSchema = z.object({
  requestId: z.number().int(),
  type: z.literal('listGameFolders'),
  libraryFolderPath: z.string(),
});

export type WorkerRequest = z.infer<typeof workerRequestSchema>;

export const gameFolderListingSchema = z.object({
  name: z.string(),
  path: z.string(),
  executables: z.array(
    z.object({
      relativePath: z.string(),
      absolutePath: z.string(),
      sizeInBytes: z.number().nonnegative(),
    }),
  ),
});

export type GameFolderListing = z.infer<typeof gameFolderListingSchema>;

export const libraryFolderListingSchema = z.discriminatedUnion('isFound', [
  z.object({isFound: z.literal(true), gameFolders: z.array(gameFolderListingSchema)}),
  z.object({isFound: z.literal(false)}),
]);

export type LibraryFolderListing = z.infer<typeof libraryFolderListingSchema>;

export const workerMessageSchema = z.discriminatedUnion('type', [
  z.object({
    requestId: z.number().int(),
    type: z.literal('progress'),
    scannedFolderCount: z.number().int().nonnegative(),
    totalFolderCount: z.number().int().nonnegative(),
  }),
  z.object({
    requestId: z.number().int(),
    type: z.literal('completed'),
    listing: libraryFolderListingSchema,
  }),
  z.object({requestId: z.number().int(), type: z.literal('failed'), message: z.string()}),
]);

export type WorkerMessage = z.infer<typeof workerMessageSchema>;
