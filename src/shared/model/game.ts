import {z} from 'zod';
import {gameInformationSchema} from './game-information';

export const gameStores = ['local'] as const;

export const gameStoreSchema = z.enum(gameStores);

export type GameStore = z.infer<typeof gameStoreSchema>;

export const metadataProviders = ['rawg'] as const;

export const metadataProviderIdSchema = z.enum(metadataProviders);

export type MetadataProviderId = z.infer<typeof metadataProviderIdSchema>;

export const gameMetadataSchema = gameInformationSchema.extend({
  provider: metadataProviderIdSchema,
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

// Its information is the one to show: what the user wrote, then the provider's, then the folder name.
export const gameSummarySchema = gameInformationSchema.extend({
  id: z.number().int().positive(),
  originalInformation: gameInformationSchema,
  store: gameStoreSchema,
  executablePath: z.string(),
  gameFolderPath: z.string(),
  addedAt: z.date(),
  metadata: gameMetadataSchema
    .pick({provider: true, rating: true})
    .extend({providerGameId: z.string()})
    .nullable(),
  bannerUrl: z.string().nullable(),
  coverUrl: z.string().nullable(),
  isBannerChosen: z.boolean(),
  hasProviderBanner: z.boolean(),
  playtime: playtimeSchema,
});

export type GameSummary = z.infer<typeof gameSummarySchema>;

export const runningGameIdsSchema = z.array(z.number().int().positive());

export const chosenImageKindSchema = z.enum(['cover', 'banner']);

export type ChosenImageKind = z.infer<typeof chosenImageKindSchema>;
