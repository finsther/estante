import {app, Menu, nativeImage, Tray, type NativeImage} from 'electron';
import trayIconPath from '../../resources/tray-icon.png?asset';
import windowsTrayIconPath from '../../resources/tray-icon.ico?asset';
import type {MainProcessMessages} from './messages';

const TRAY_ICON_SIZE = 16;

// Windows picks the sharpest size inside the ICO for each display scale.
function trayIcon(): NativeImage {
  return process.platform === 'win32'
    ? nativeImage.createFromPath(windowsTrayIconPath)
    : nativeImage
        .createFromPath(trayIconPath)
        .resize({width: TRAY_ICON_SIZE, height: TRAY_ICON_SIZE});
}

export interface SystemTray {
  showIn: (messages: MainProcessMessages) => void;
  destroy: () => void;
}

export function createSystemTray(
  showMainWindow: () => void,
  initialMessages: MainProcessMessages,
): SystemTray {
  const tray = new Tray(trayIcon());

  function showIn({tray: trayMessages}: MainProcessMessages): void {
    tray.setToolTip(trayMessages.tooltip);
    tray.setContextMenu(
      Menu.buildFromTemplate([
        {label: trayMessages.open, click: showMainWindow},
        {type: 'separator'},
        {
          label: trayMessages.quit,
          click: () => {
            app.quit();
          },
        },
      ]),
    );
  }

  showIn(initialMessages);
  tray.on('click', showMainWindow);
  return {
    showIn,
    destroy: () => {
      tray.destroy();
    },
  };
}
