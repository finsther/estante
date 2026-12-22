import {z} from 'zod';
import {achievementProgressSchema} from './achievement';

export const gameStores = ['local', 'steam'] as const;

export const gameStoreSchema = z.enum(gameStores);

export type GameStore = z.infer<typeof gameStoreSchema>;

export const metadataProviders = ['rawg'] as const;

export const metadataProviderIdSchema = z.enum(metadataProviders);

export type MetadataProviderId = z.infer<typeof metadataProviderIdSchema>;

export const gameMetadataSchema = z.object({
  provider: metadataProviderIdSchema,
  name: z.string(),
  genres: z.array(z.string()),
  developers: z.array(z.string()),
  releaseYear: z.number().int().nullable(),
  description: z.string().nullable(),
  rating: z.number().nonnegative().nullable(),
});

export type GameMetadata = z.infer<typeof gameMetadataSchema>;

export const providerGameCandidateSchema = z.object({
  providerGameId: z.string(),
  name: z.string(),
  releaseYear: z.number().int().nullable(),
  genres: z.array(z.string()),
});

export type ProviderGameCandidate = z.infer<typeof providerGameCandidateSchema>;

export const playtimeSchema = z.object({
  totalMilliseconds: z.number().int().nonnegative(),
  sessionCount: z.number().int().nonnegative(),
  lastPlayedAt: z.date().nullable(),
  lastSessionMilliseconds: z.number().int().nonnegative().nullable(),
});

export type Playtime = z.infer<typeof playtimeSchema>;

export const gameSummarySchema = z.object({
  id: z.number().int().positive(),
  name: z.string(),
  store: gameStoreSchema,
  // Null when the store opens the game, not Estante.
  executablePath: z.string().nullable(),
  gameFolderPath: z.string(),
  addedAt: z.date(),
  metadata: gameMetadataSchema.extend({providerGameId: z.string()}).nullable(),
  bannerUrl: z.string().nullable(),
  coverUrl: z.string().nullable(),
  isBannerChosen: z.boolean(),
  hasProviderBanner: z.boolean(),
  playtime: playtimeSchema,
  // Null when nothing is known about the game's achievements or it has none.
  achievementProgress: achievementProgressSchema.nullable(),
});

export type GameSummary = z.infer<typeof gameSummarySchema>;

export const runningGameIdsSchema = z.array(z.number().int().positive());

export const chosenImageKindSchema = z.enum(['cover', 'banner']);

export type ChosenImageKind = z.infer<typeof chosenImageKindSchema>;
