import {z} from 'zod';

export const achievementSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  // Hidden until it is earned, because its name or description gives the story away.
  isHidden: z.boolean(),
  // The user asked to see this hidden achievement before earning it.
  isRevealed: z.boolean(),
  // Set by the user's own mark, which never stands for an unlock in Steam.
  markedAt: z.date().nullable(),
  // What Steam recorded; it does not always keep the date.
  steamUnlock: z.object({unlockedAt: z.date().nullable()}).nullable(),
  // How many of the game's players in Steam have it, from 0 to 100; null until Steam tells.
  playerPercentage: z.number().min(0).max(100).nullable(),
});

export type Achievement = z.infer<typeof achievementSchema>;

export const achievementListSchema = z.object({
  // Pending until Steam could be asked for the game's list.
  status: z.enum(['pending', 'notFound', 'found']),
  achievements: z.array(achievementSchema),
});

export type AchievementList = z.infer<typeof achievementListSchema>;

export const achievementProgressSchema = z.object({
  achievedCount: z.number().int().nonnegative(),
  totalCount: z.number().int().positive(),
});

export type AchievementProgress = z.infer<typeof achievementProgressSchema>;
