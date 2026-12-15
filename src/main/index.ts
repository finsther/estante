import {app, BrowserWindow} from 'electron';
import {registerRequestHandlers} from './ipc/register-request-handlers';
import {createMainWindow} from './main-window';

const developmentServerUrl = app.isPackaged ? undefined : process.env.ELECTRON_RENDERER_URL;

async function start(): Promise<void> {
  await app.whenReady();
  registerRequestHandlers(developmentServerUrl);
  createMainWindow(developmentServerUrl);

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow(developmentServerUrl);
    }
  });
}

if (app.requestSingleInstanceLock()) {
  app.on('second-instance', () => {
    const [mainWindow] = BrowserWindow.getAllWindows();
    if (mainWindow?.isMinimized()) {
      mainWindow.restore();
    }
    mainWindow?.focus();
  });
  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
      app.quit();
    }
  });
  void start();
} else {
  app.quit();
}
