import {z} from 'zod';

export const gameStores = ['local'] as const;

export const gameStoreSchema = z.enum(gameStores);

export type GameStore = z.infer<typeof gameStoreSchema>;

export const gameSummarySchema = z.object({
  id: z.number().int().positive(),
  name: z.string(),
  store: gameStoreSchema,
  executablePath: z.string(),
  gameFolderPath: z.string(),
  addedAt: z.date(),
});

export type GameSummary = z.infer<typeof gameSummarySchema>;
