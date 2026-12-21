import {z} from 'zod';

export const systemSettingsSchema = z.object({
  keepRunningInTray: z.boolean(),
  openAtLogin: z.boolean(),
  canOpenAtLogin: z.boolean(),
});

export type SystemSettings = z.infer<typeof systemSettingsSchema>;

export const systemSettingsChangeSchema = systemSettingsSchema
  .pick({keepRunningInTray: true, openAtLogin: true})
  .partial();

export type SystemSettingsChange = z.infer<typeof systemSettingsChangeSchema>;
