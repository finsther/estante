import {z} from 'zod';
import {languagePreferenceSchema} from './interface-language';

export const systemSettingsSchema = z.object({
  language: languagePreferenceSchema,
  keepRunningInTray: z.boolean(),
  openAtLogin: z.boolean(),
  canOpenAtLogin: z.boolean(),
});

export type SystemSettings = z.infer<typeof systemSettingsSchema>;

export const systemSettingsChangeSchema = systemSettingsSchema
  .pick({language: true, keepRunningInTray: true, openAtLogin: true})
  .partial();

export type SystemSettingsChange = z.infer<typeof systemSettingsChangeSchema>;
