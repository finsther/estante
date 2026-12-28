import {z} from 'zod';
import {
  closestInterfaceLanguage,
  languagePreferenceSchema,
  type InterfaceLanguage,
  type LanguagePreference,
} from '../../shared/model/interface-language';
import type {SystemSettings, SystemSettingsChange} from '../../shared/model/system-settings';
import type {LoginItem} from '../ports/login-item';
import type {SettingRepository} from '../ports/setting-repository';

export interface SystemSettingsDependencies {
  readonly settings: SettingRepository;
  readonly loginItem: LoginItem;
}

const LANGUAGE = 'language';
const KEEP_RUNNING_IN_TRAY = 'keepRunningInTray';

function readLanguagePreference(settings: SettingRepository): LanguagePreference {
  return settings.read(LANGUAGE, languagePreferenceSchema) ?? 'system';
}

export function readInterfaceLanguage(
  settings: SettingRepository,
  systemLocales: readonly string[],
): InterfaceLanguage {
  const preference = readLanguagePreference(settings);
  return preference === 'system' ? closestInterfaceLanguage(systemLocales) : preference;
}

// On by default: closing the window should not stop the time of a game still running.
export function keepsRunningInTray(settings: SettingRepository): boolean {
  return settings.read(KEEP_RUNNING_IN_TRAY, z.boolean()) ?? true;
}

export function readSystemSettings({
  settings,
  loginItem,
}: SystemSettingsDependencies): SystemSettings {
  const canOpenAtLogin = loginItem.isAvailable();
  return {
    language: readLanguagePreference(settings),
    keepRunningInTray: keepsRunningInTray(settings),
    openAtLogin: canOpenAtLogin && loginItem.isOpenAtLogin(),
    canOpenAtLogin,
  };
}

export function changeSystemSettings(
  dependencies: SystemSettingsDependencies,
  {language, keepRunningInTray, openAtLogin}: SystemSettingsChange,
): SystemSettings {
  if (language !== undefined) {
    dependencies.settings.save(LANGUAGE, language);
  }
  if (keepRunningInTray !== undefined) {
    dependencies.settings.save(KEEP_RUNNING_IN_TRAY, keepRunningInTray);
  }
  if (openAtLogin !== undefined && dependencies.loginItem.isAvailable()) {
    dependencies.loginItem.setOpenAtLogin(openAtLogin);
  }
  return readSystemSettings(dependencies);
}
