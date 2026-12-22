import {z} from 'zod';

export const GAME_NAME_MAXIMUM_LENGTH = 256;

// The genres RAWG has; Estante shows each one in the user's language.
export const knownGenres = [
  'Action',
  'Adventure',
  'Arcade',
  'Board Games',
  'Card',
  'Casual',
  'Educational',
  'Family',
  'Fighting',
  'Indie',
  'Massively Multiplayer',
  'Platformer',
  'Puzzle',
  'RPG',
  'Racing',
  'Shooter',
  'Simulation',
  'Sports',
  'Strategy',
] as const;

export type KnownGenre = (typeof knownGenres)[number];

export const gameInformationSchema = z.object({
  name: z.string(),
  genres: z.array(z.string()),
  developers: z.array(z.string()),
  releaseYear: z.number().int().nullable(),
  description: z.string().nullable(),
});

export type GameInformation = z.infer<typeof gameInformationSchema>;

export const writtenGameInformationSchema = gameInformationSchema.extend({
  name: z.string().trim().min(1).max(GAME_NAME_MAXIMUM_LENGTH),
  releaseYear: z.number().int().min(1000).max(9999).nullable(),
});

// Only the fields the user changed; an empty value is a change too, such as a description they deleted.
export const gameInformationEditsSchema = gameInformationSchema.partial();

export type GameInformationEdits = z.infer<typeof gameInformationEditsSchema>;

function isSameValue(first: unknown, second: unknown): boolean {
  return JSON.stringify(first) === JSON.stringify(second);
}

export function findEdits(
  original: GameInformation,
  written: GameInformation,
): GameInformationEdits {
  return gameInformationEditsSchema.parse(
    Object.fromEntries(
      gameInformationSchema
        .keyof()
        .options.filter(field => !isSameValue(original[field], written[field]))
        .map(field => [field, written[field]]),
    ),
  );
}

export function hasEdits(original: GameInformation, written: GameInformation): boolean {
  return Object.keys(findEdits(original, written)).length > 0;
}

export function withEdits(original: GameInformation, edits: GameInformationEdits): GameInformation {
  return gameInformationSchema.parse({...original, ...edits});
}
