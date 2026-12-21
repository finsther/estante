import {app, Menu, nativeImage, Tray, type NativeImage} from 'electron';
import trayIconPath from '../../resources/tray-icon.png?asset';
import windowsTrayIconPath from '../../resources/tray-icon.ico?asset';
import {mainProcessMessages} from './messages/es-MX';

const trayMessages = mainProcessMessages.tray;
const TRAY_ICON_SIZE = 16;

// Windows picks the sharpest size inside the ICO for each display scale.
function trayIcon(): NativeImage {
  return process.platform === 'win32'
    ? nativeImage.createFromPath(windowsTrayIconPath)
    : nativeImage
        .createFromPath(trayIconPath)
        .resize({width: TRAY_ICON_SIZE, height: TRAY_ICON_SIZE});
}

export function createSystemTray(showMainWindow: () => void): Tray {
  const tray = new Tray(trayIcon());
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
  tray.on('click', showMainWindow);
  return tray;
}
