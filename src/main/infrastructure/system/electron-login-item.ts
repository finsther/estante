import {app} from 'electron';
import type {LoginItem} from '../../ports/login-item';

export const START_IN_TRAY_ARGUMENT = '--start-in-tray';

const loginItemOptions = {args: [START_IN_TRAY_ARGUMENT]};

// In development the login item would point at the bare Electron binary, so only the installed app offers it.
export class ElectronLoginItem implements LoginItem {
  isAvailable(): boolean {
    return app.isPackaged && process.platform === 'win32';
  }

  isOpenAtLogin(): boolean {
    return app.getLoginItemSettings(loginItemOptions).openAtLogin;
  }

  setOpenAtLogin(openAtLogin: boolean): void {
    app.setLoginItemSettings({...loginItemOptions, openAtLogin});
  }
}
