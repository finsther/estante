import {z} from 'zod';
import {gameSummarySchema} from './game';

export const playSessionSchema = z.object({
  gameId: z.number().int().positive(),
  startedAt: z.date(),
  endedAt: z.date(),
});

export type PlaySession = z.infer<typeof playSessionSchema>;

export const playedGameSchema = gameSummarySchema.pick({
  id: true,
  name: true,
  coverUrl: true,
  bannerUrl: true,
});

export type PlayedGame = z.infer<typeof playedGameSchema>;

export const playHistorySchema = z.object({
  // Oldest first.
  sessions: z.array(playSessionSchema),
  // Every game with a session, even one that already left the library.
  games: z.array(playedGameSchema),
});

export type PlayHistory = z.infer<typeof playHistorySchema>;
