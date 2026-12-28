import {z} from 'zod';

export const interfaceLanguages = ['es-MX', 'en-US'] as const;
export type InterfaceLanguage = (typeof interfaceLanguages)[number];

export const languagePreferences = ['system', ...interfaceLanguages] as const;
export const languagePreferenceSchema = z.enum(languagePreferences);
export type LanguagePreference = z.infer<typeof languagePreferenceSchema>;

// The main process writes it in the address of the window, so the first paint already has its language.
export const LANGUAGE_PARAMETER = 'language';

const languageOfCode: Partial<Record<string, InterfaceLanguage>> = {es: 'es-MX', en: 'en-US'};
const FALLBACK_LANGUAGE: InterfaceLanguage = 'en-US';

// The locales come in the order the user prefers them, such as "es-ES" or "en-GB".
export function closestInterfaceLanguage(locales: readonly string[]): InterfaceLanguage {
  for (const locale of locales) {
    const [languageCode = ''] = locale.toLowerCase().split('-');
    const language = languageOfCode[languageCode];
    if (language !== undefined) {
      return language;
    }
  }
  return FALLBACK_LANGUAGE;
}
