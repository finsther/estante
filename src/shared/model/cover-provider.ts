import {z} from 'zod';

const credentialSchema = z.string().trim().min(1).max(200);

export const coverProviderCredentialsSchema = z.object({
  clientId: credentialSchema,
  clientSecret: credentialSchema,
});

export type CoverProviderCredentials = z.infer<typeof coverProviderCredentialsSchema>;
