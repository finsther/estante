import {app, BrowserWindow, dialog} from 'electron';
import log from 'electron-log/main';
import {join} from 'node:path';
import {createScanLibraryFolder} from './application/scan-library-folder';
import {configureLogging} from './infrastructure/configure-logging';
import {openDatabase} from './infrastructure/database/open-database';
import {SqliteGameRepository} from './infrastructure/database/sqlite-game-repository';
import {SqliteLibraryFolderRepository} from './infrastructure/database/sqlite-library-folder-repository';
import {DetachedProcessGameLauncher} from './infrastructure/process/detached-process-game-launcher';
import {ShellFileExplorer} from './infrastructure/shell/shell-file-explorer';
import {WorkerLibraryFolderScanner} from './infrastructure/worker/worker-library-folder-scanner';
import {registerRequestHandlers} from './ipc/register-request-handlers';
import {rendererLibraryEvents} from './ipc/renderer-library-events';
import {createMainWindow} from './main-window';
import {mainProcessMessages} from './messages/es-MX';

const developmentServerUrl = app.isPackaged ? undefined : process.env.ELECTRON_RENDERER_URL;

// electron-builder copies the migrations next to the app as an extra resource; src/ is not shipped.
const migrationsFolder = app.isPackaged
  ? join(process.resourcesPath, 'migrations')
  : join(app.getAppPath(), 'src/main/infrastructure/database/migrations');

async function start(): Promise<void> {
  const userDataPath = app.getPath('userData');
  configureLogging(userDataPath);
  await app.whenReady();

  const database = await openDatabase({
    databasePath: join(userDataPath, 'estante.db'),
    backupPath: join(userDataPath, 'estante.backup.db'),
    migrationsFolder,
  });
  const libraryFolders = new SqliteLibraryFolderRepository(database);
  const games = new SqliteGameRepository(database);
  const clock = (): Date => new Date();

  registerRequestHandlers({
    libraryFolders,
    games,
    launcher: new DetachedProcessGameLauncher(),
    fileExplorer: new ShellFileExplorer(),
    events: rendererLibraryEvents,
    clock,
    developmentServerUrl,
    scanLibraryFolder: createScanLibraryFolder({
      libraryFolders,
      games,
      clock,
      scanner: new WorkerLibraryFolderScanner(join(__dirname, 'worker.js')),
      events: rendererLibraryEvents,
    }),
  });
  createMainWindow(developmentServerUrl);

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow(developmentServerUrl);
    }
  });
}

function stopWithError(error: unknown): void {
  log.error('Estante could not start', error);
  dialog.showErrorBox(
    mainProcessMessages.databaseError.title,
    mainProcessMessages.databaseError.detail,
  );
  app.exit(1);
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
  start().catch(stopWithError);
} else {
  app.quit();
}
