import {BrowserWindow} from 'electron';
import {join} from 'node:path';

const DEFAULT_WIDTH = 1440;
const DEFAULT_HEIGHT = 900;
const MINIMUM_WIDTH = 1024;
const MINIMUM_HEIGHT = 640;
// Same value as --md-sys-color-surface, so the window never flashes white before the first paint.
const SURFACE_COLOR = '#0f1414';

export function createMainWindow(developmentServerUrl: string | undefined): BrowserWindow {
  const mainWindow = new BrowserWindow({
    width: DEFAULT_WIDTH,
    height: DEFAULT_HEIGHT,
    minWidth: MINIMUM_WIDTH,
    minHeight: MINIMUM_HEIGHT,
    show: false,
    backgroundColor: SURFACE_COLOR,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });
  mainWindow.webContents.setWindowOpenHandler(() => ({action: 'deny'}));
  mainWindow.webContents.on('will-navigate', event => {
    event.preventDefault();
  });

  if (developmentServerUrl === undefined) {
    void mainWindow.loadFile(join(__dirname, '../renderer/index.html'));
  } else {
    void mainWindow.loadURL(developmentServerUrl);
  }
  return mainWindow;
}
