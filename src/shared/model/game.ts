import {z} from 'zod';
import {achievementProgressSchema} from './achievement';
import {gameInformationSchema} from './game-information';

export const onlineStores = ['steam', 'epic', 'gog'] as const;

export const onlineStoreSchema = z.enum(onlineStores);

export type OnlineStore = z.infer<typeof onlineStoreSchema>;

// Windows limits what its shell opens to about 2,048 characters, which the path of the executable shares.
export const LAUNCH_ARGUMENTS_MAXIMUM_LENGTH = 1024;

export const launchArgumentsSchema = z.string().trim().max(LAUNCH_ARGUMENTS_MAXIMUM_LENGTH);

export const gameStores = ['local', ...onlineStores] as const;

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
  // Null when the store opens the game, not Estante.
  executablePath: z.string().nullable(),
  // Null when the store opens the game, and empty when the user wrote none.
  launchArguments: z.string().nullable(),
  gameFolderPath: z.string(),
  addedAt: z.date(),
  isFavorite: z.boolean(),
  metadata: gameMetadataSchema
    .pick({provider: true, rating: true})
    .extend({providerGameId: z.string()})
    .nullable(),
  bannerUrl: z.string().nullable(),
  coverUrl: z.string().nullable(),
  isBannerChosen: z.boolean(),
  hasProviderBanner: z.boolean(),
  isCoverChosen: z.boolean(),
  hasProviderCover: z.boolean(),
  playtime: playtimeSchema,
  // Null when nothing is known about the game's achievements or it has none.
  achievementProgress: achievementProgressSchema.nullable(),
});

export type GameSummary = z.infer<typeof gameSummarySchema>;

export const runningGameIdsSchema = z.array(z.number().int().positive());

export const chosenImageKindSchema = z.enum(['cover', 'banner']);

export type ChosenImageKind = z.infer<typeof chosenImageKindSchema>;
