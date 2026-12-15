import {z} from 'zod';

export const gameSummarySchema = z.object({
  id: z.number().int().positive(),
  name: z.string(),
  executablePath: z.string(),
  gameFolderPath: z.string(),
  addedAt: z.date(),
});

export type GameSummary = z.infer<typeof gameSummarySchema>;
