import {app, BrowserWindow, dialog} from 'electron';
import log from 'electron-log/main';
import {join} from 'node:path';
import {createScanLibraryFolder} from './application/scan-library-folder';
import {createSyncGameMetadata} from './application/sync-game-metadata';
import {configureLogging} from './infrastructure/configure-logging';
import {openDatabase} from './infrastructure/database/open-database';
import {SqliteGameMetadataRepository} from './infrastructure/database/sqlite-game-metadata-repository';
import {SqliteGameRepository} from './infrastructure/database/sqlite-game-repository';
import {SqliteLibraryFolderRepository} from './infrastructure/database/sqlite-library-folder-repository';
import {createGameMetadataProvider} from './infrastructure/metadata/create-game-metadata-provider';
import {DetachedProcessGameLauncher} from './infrastructure/process/detached-process-game-launcher';
import {ShellFileExplorer} from './infrastructure/shell/shell-file-explorer';
import {ShellWebBrowser} from './infrastructure/shell/shell-web-browser';
import {WorkerLibraryFolderScanner} from './infrastructure/worker/worker-library-folder-scanner';
import {registerRequestHandlers} from './ipc/register-request-handlers';
import {rendererLibraryEvents} from './ipc/renderer-library-events';
import {createMainWindow} from './main-window';
import {mainProcessMessages} from './messages/es-MX';
import type {LibraryEvents} from './ports/library-events';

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
  const metadata = new SqliteGameMetadataRepository(database);
  const clock = (): Date => new Date();

  const metadataProvider = createGameMetadataProvider(import.meta.env.MAIN_VITE_RAWG_API_KEY);
  const syncGameMetadata =
    metadataProvider === undefined
      ? undefined
      : createSyncGameMetadata({
          metadata,
          provider: metadataProvider,
          events: rendererLibraryEvents,
          clock,
        });
  function syncGameMetadataInBackground(): void {
    syncGameMetadata?.().catch((error: unknown) => {
      // Only the message: the failed request carries the RAWG key in its query.
      log.warn('Game metadata could not be synced', error instanceof Error ? error.message : error);
    });
  }

  // Every change to the library may bring games that have no metadata yet.
  const events: LibraryEvents = {
    scanProgressed: progress => {
      rendererLibraryEvents.scanProgressed(progress);
    },
    libraryChanged: () => {
      rendererLibraryEvents.libraryChanged();
      syncGameMetadataInBackground();
    },
  };

  registerRequestHandlers({
    libraryFolders,
    games,
    metadata,
    metadataProvider,
    launcher: new DetachedProcessGameLauncher(),
    fileExplorer: new ShellFileExplorer(),
    webBrowser: new ShellWebBrowser(),
    events,
    clock,
    developmentServerUrl,
    scanLibraryFolder: createScanLibraryFolder({
      libraryFolders,
      games,
      clock,
      scanner: new WorkerLibraryFolderScanner(join(__dirname, 'worker.js')),
      events,
    }),
  });
  createMainWindow(developmentServerUrl);
  syncGameMetadataInBackground();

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
