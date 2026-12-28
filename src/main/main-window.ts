import {app, BrowserWindow} from 'electron';
import {join} from 'node:path';
import {LANGUAGE_PARAMETER, type InterfaceLanguage} from '../shared/model/interface-language';

const DEFAULT_WIDTH = 1440;
const DEFAULT_HEIGHT = 900;
const MINIMUM_WIDTH = 1024;
const MINIMUM_HEIGHT = 640;
// Same value as --md-sys-color-surface, so the window never flashes white before the first paint.
const SURFACE_COLOR = '#0f1414';

interface InterfaceSource {
  readonly developmentServerUrl: string | undefined;
  readonly language: InterfaceLanguage;
}

interface MainWindowOptions extends InterfaceSource {
  readonly isShownWhenReady: boolean;
}

export async function loadInterface(
  mainWindow: BrowserWindow,
  {developmentServerUrl, language}: InterfaceSource,
): Promise<void> {
  // The route is in the hash, so the screen stays the same when only the language changes.
  const {hash} = new URL(mainWindow.webContents.getURL() || 'about:blank');
  if (developmentServerUrl === undefined) {
    await mainWindow.loadFile(join(__dirname, '../renderer/index.html'), {
      query: {[LANGUAGE_PARAMETER]: language},
      hash,
    });
  } else {
    const url = new URL(developmentServerUrl);
    url.searchParams.set(LANGUAGE_PARAMETER, language);
    url.hash = hash;
    await mainWindow.loadURL(url.href);
  }
}

export function createMainWindow({
  developmentServerUrl,
  language,
  isShownWhenReady,
}: MainWindowOptions): BrowserWindow {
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
      // On Windows, Electron would download its dictionaries from the internet.
      spellcheck: false,
    },
  });

  mainWindow.once('ready-to-show', () => {
    if (isShownWhenReady) {
      mainWindow.show();
    }
  });
  mainWindow.webContents.setWindowOpenHandler(() => ({action: 'deny'}));
  mainWindow.webContents.on('will-navigate', event => {
    event.preventDefault();
  });

  void loadInterface(mainWindow, {developmentServerUrl, language});
  return mainWindow;
}

export function bringToFront(mainWindow: BrowserWindow): void {
  if (mainWindow.isMinimized()) {
    mainWindow.restore();
  }
  mainWindow.show();
  mainWindow.focus();
}

// Hiding instead of closing keeps Estante running, so games launched from it go on counting their time.
export function hideOnClose(mainWindow: BrowserWindow, shouldHide: () => boolean): void {
  let isQuitting = false;
  app.once('before-quit', () => {
    isQuitting = true;
  });
  mainWindow.on('close', event => {
    if (!isQuitting && shouldHide()) {
      event.preventDefault();
      mainWindow.hide();
    }
  });
}
