import {z} from 'zod';

export const applicationUpdateSchema = z.discriminatedUnion('status', [
  z.object({status: z.enum(['unavailable', 'checking', 'upToDate', 'failed'])}),
  z.object({
    status: z.literal('downloading'),
    version: z.string(),
    percentage: z.int().min(0).max(100),
  }),
  z.object({status: z.literal('ready'), version: z.string()}),
]);

export type ApplicationUpdate = z.infer<typeof applicationUpdateSchema>;
