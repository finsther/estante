import {z} from 'zod';
import type {SystemSettings, SystemSettingsChange} from '../../shared/model/system-settings';
import type {LoginItem} from '../ports/login-item';
import type {SettingRepository} from '../ports/setting-repository';

export interface SystemSettingsDependencies {
  readonly settings: SettingRepository;
  readonly loginItem: LoginItem;
}

const KEEP_RUNNING_IN_TRAY = 'keepRunningInTray';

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
    keepRunningInTray: keepsRunningInTray(settings),
    openAtLogin: canOpenAtLogin && loginItem.isOpenAtLogin(),
    canOpenAtLogin,
  };
}

export function changeSystemSettings(
  dependencies: SystemSettingsDependencies,
  {keepRunningInTray, openAtLogin}: SystemSettingsChange,
): SystemSettings {
  if (keepRunningInTray !== undefined) {
    dependencies.settings.save(KEEP_RUNNING_IN_TRAY, keepRunningInTray);
  }
  if (openAtLogin !== undefined && dependencies.loginItem.isAvailable()) {
    dependencies.loginItem.setOpenAtLogin(openAtLogin);
  }
  return readSystemSettings(dependencies);
}
