import {z} from 'zod';

// Where the key Estante reaches the provider with comes from: the user's own, the one built in, or none.
export const apiKeySourceSchema = z.enum(['user', 'bundled', 'none']);

export type ApiKeySource = z.infer<typeof apiKeySourceSchema>;
