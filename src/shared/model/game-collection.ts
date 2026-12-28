import {z} from 'zod';

export const COLLECTION_NAME_MAXIMUM_LENGTH = 60;

export const collectionNameSchema = z.string().trim().min(1).max(COLLECTION_NAME_MAXIMUM_LENGTH);

export const gameCollectionSchema = z.object({
  id: z.number().int().positive(),
  name: z.string(),
  gameIds: z.array(z.number().int().positive()),
});

export type GameCollection = z.infer<typeof gameCollectionSchema>;
