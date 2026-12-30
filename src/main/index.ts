import {app, dialog, Menu, type BrowserWindow} from 'electron';
import log from 'electron-log/main';
import {join} from 'node:path';
import {onlineStores} from '../shared/model/game';
import {closestInterfaceLanguage, type InterfaceLanguage} from '../shared/model/interface-language';
import {ApplicationUpdates} from './application/application-updates';
import {createDownloadProviderImages} from './application/download-provider-images';
import {PlaytimeTracker} from './application/playtime-tracker';
import {createScanLibraryFolder} from './application/scan-library-folder';
import {createIsSharedFolder, type IsSharedFolder} from './application/shared-folders';
import {createSyncAchievements} from './application/sync-achievements';
import {createSyncGameCovers} from './application/sync-game-covers';
import {createSyncGameMetadata} from './application/sync-game-metadata';
import {createSyncStoreLibrary} from './application/sync-store-library';
import {keepsRunningInTray, readInterfaceLanguage} from './application/system-settings';
import {configureLogging} from './infrastructure/configure-logging';
import {IgdbCoverProviderAccess} from './infrastructure/covers/igdb-cover-provider-access';
import {openDatabase, type EstanteDatabase} from './infrastructure/database/open-database';
import {SqliteAchievementRepository} from './infrastructure/database/sqlite-achievement-repository';
import {SqliteGameCoverRepository} from './infrastructure/database/sqlite-game-cover-repository';
import {SqliteGameCollectionRepository} from './infrastructure/database/sqlite-game-collection-repository';
import {SqliteGameEditRepository} from './infrastructure/database/sqlite-game-edit-repository';
import {SqliteGameImageRepository} from './infrastructure/database/sqlite-game-image-repository';
import {SqliteGameMetadataRepository} from './infrastructure/database/sqlite-game-metadata-repository';
import {SqliteGameRepository} from './infrastructure/database/sqlite-game-repository';
import {SqliteLibraryFolderRepository} from './infrastructure/database/sqlite-library-folder-repository';
import {SqliteLibraryBackups} from './infrastructure/database/sqlite-library-backups';
import {SqlitePlaySessionRepository} from './infrastructure/database/sqlite-play-session-repository';
import {SqliteSettingRepository} from './infrastructure/database/sqlite-setting-repository';
import {EpicProtocolGameLauncher} from './infrastructure/epic/epic-protocol-game-launcher';
import {FileSystemEpicLibrary} from './infrastructure/epic/file-system-epic-library';
import {findEpicManifestsFolder} from './infrastructure/epic/find-epic-manifests-folder';
import {GogGameLauncher} from './infrastructure/gog/gog-game-launcher';
import {GOG_GAMES_KEY, GogRegistry} from './infrastructure/gog/gog-registry';
import {RegistryGogLibrary} from './infrastructure/gog/registry-gog-library';
import {createImageDownloader} from './infrastructure/images/create-image-downloader';
import {FileSystemImageFileStore} from './infrastructure/images/file-system-image-file-store';
import {NativeImageChosenImageReader} from './infrastructure/images/native-image-chosen-image-reader';
import {
  registerSavedImageScheme,
  serveSavedImages,
} from './infrastructure/images/saved-image-protocol';
import {RawgMetadataProviderAccess} from './infrastructure/metadata/rawg-metadata-provider-access';
import {SafeStorageApiKeyStore} from './infrastructure/secrets/safe-storage-api-key-store';
import {SafeStorageCoverProviderCredentialsStore} from './infrastructure/secrets/safe-storage-cover-provider-credentials-store';
import {DetachedProcessGameLauncher} from './infrastructure/process/detached-process-game-launcher';
import {ShellFileExplorer} from './infrastructure/shell/shell-file-explorer';
import {ShellWebBrowser} from './infrastructure/shell/shell-web-browser';
import {FileSystemSteamAchievementFiles} from './infrastructure/steam/file-system-steam-achievement-files';
import {FileSystemSteamLibrary} from './infrastructure/steam/file-system-steam-library';
import {findSteamFolder} from './infrastructure/steam/find-steam-folder';
import {SteamProtocolGameLauncher} from './infrastructure/steam/steam-protocol-game-launcher';
import {createSteamWebAchievementCatalog} from './infrastructure/steam/steam-web-achievement-catalog';
import {ElectronApplicationUpdater} from './infrastructure/system/electron-application-updater';
import {
  ElectronLoginItem,
  START_IN_TRAY_ARGUMENT,
} from './infrastructure/system/electron-login-item';
import {listSystemFolders} from './infrastructure/system/list-system-folders';
import {openWindowsRegistry} from './infrastructure/system/open-windows-registry';
import {WorkerLibraryFolderScanner} from './infrastructure/worker/worker-library-folder-scanner';
import {registerRequestHandlers} from './ipc/register-request-handlers';
import {
  rendererApplicationUpdateEvents,
  rendererLibraryEvents,
  rendererPlaytimeEvents,
} from './ipc/renderer-library-events';
import {bringToFront, createMainWindow, hideOnClose, loadInterface} from './main-window';
import {mainProcessMessages, type MainProcessMessages} from './messages';
import type {LibraryEvents} from './ports/library-events';
import {createSystemTray} from './system-tray';

const developmentServerUrl = app.isPackaged ? undefined : process.env.ELECTRON_RENDERER_URL;

// The end-to-end tests point these at stores of their own, or at none.
const developmentStores = app.isPackaged
  ? {}
  : {
      steamFolder: process.env.ESTANTE_STEAM_FOLDER,
      epicManifestsFolder: process.env.ESTANTE_EPIC_MANIFESTS_FOLDER,
      gogGamesKey: process.env.ESTANTE_GOG_GAMES_KEY,
    };

// electron-builder copies the migrations next to the app as an extra resource; src/ is not shipped.
const migrationsFolder = app.isPackaged
  ? join(process.resourcesPath, 'migrations')
  : join(app.getAppPath(), 'src/main/infrastructure/database/migrations');

// Estante can stay in the tray for days, and may start with Windows before there is a connection.
const UPDATE_CHECK_INTERVAL_IN_MILLISECONDS = 4 * 60 * 60 * 1000;

function systemLocales(): string[] {
  const developmentLocale = app.isPackaged ? undefined : process.env.ESTANTE_SYSTEM_LOCALE;
  return developmentLocale === undefined ? app.getPreferredSystemLanguages() : [developmentLocale];
}

function messageOf(error: unknown): unknown {
  return error instanceof Error ? error.message : error;
}

// Without the registry there are no GOG games to find, but the rest of Estante works.
async function openGogRegistry(): Promise<GogRegistry | undefined> {
  try {
    const windowsRegistry = await openWindowsRegistry();
    return (
      windowsRegistry &&
      new GogRegistry(windowsRegistry, developmentStores.gogGamesKey ?? GOG_GAMES_KEY)
    );
  } catch (error) {
    log.error('The registry cannot be read', error);
    return undefined;
  }
}

// Reading processes needs Windows and koffi's native module; without either, Estante still runs, only without playtime.
async function createPlaytimeTracker(
  database: EstanteDatabase,
  isSharedFolder: IsSharedFolder,
): Promise<PlaytimeTracker | undefined> {
  if (process.platform !== 'win32') {
    return undefined;
  }
  try {
    const windowsProcesses = await import('./infrastructure/process/windows-process-snapshot');
    return new PlaytimeTracker({
      processes: new windowsProcesses.WindowsProcessSnapshot(),
      sessions: new SqlitePlaySessionRepository(database),
      events: rendererPlaytimeEvents,
      clock: () => new Date(),
      isSharedFolder,
      checkFailed: error => {
        log.warn('Running games could not be checked', messageOf(error));
      },
    });
  } catch (error) {
    log.error('Playtime cannot be followed', error);
    return undefined;
  }
}

async function start(): Promise<void> {
  const userDataPath = app.getPath('userData');
  configureLogging(userDataPath);
  registerSavedImageScheme();
  // On macOS, copy and paste work through the menu.
  if (app.isPackaged && process.platform !== 'darwin') {
    Menu.setApplicationMenu(null);
  }
  await app.whenReady();
  const imagesFolderPath = join(userDataPath, 'images');
  serveSavedImages(imagesFolderPath);

  const database = await openDatabase({
    databasePath: join(userDataPath, 'estante.db'),
    backupPath: join(userDataPath, 'estante.backup.db'),
    migrationsFolder,
  });
  const libraryFolders = new SqliteLibraryFolderRepository(database);
  const games = new SqliteGameRepository(database);
  const metadata = new SqliteGameMetadataRepository(database);
  const clock = (): Date => new Date();
  const images = new SqliteGameImageRepository(database);
  const imageFiles = new FileSystemImageFileStore(imagesFolderPath);
  const settings = new SqliteSettingRepository(database);
  const loginItem = new ElectronLoginItem();
  const currentLanguage = (): InterfaceLanguage => readInterfaceLanguage(settings, systemLocales());
  const currentMessages = (): MainProcessMessages => mainProcessMessages[currentLanguage()];

  const keysFolderPath = join(userDataPath, 'keys');
  const apiKeys = new SafeStorageApiKeyStore(keysFolderPath);
  const metadataProviders = new RawgMetadataProviderAccess(await apiKeys.read('rawg'));
  const syncGameMetadata = createSyncGameMetadata({
    metadata,
    metadataProviders,
    events: rendererLibraryEvents,
    clock,
  });
  const coverProviderCredentials = new SafeStorageCoverProviderCredentialsStore(keysFolderPath);
  const coverProvider = new IgdbCoverProviderAccess(await coverProviderCredentials.read());
  const syncGameCovers = createSyncGameCovers({
    games,
    covers: new SqliteGameCoverRepository(database),
    coverProvider,
    clock,
  });
  const providerImageDependencies = {
    images,
    downloader: createImageDownloader(),
    files: imageFiles,
    events: rendererLibraryEvents,
    clock,
  };
  const downloadGameBanners = createDownloadProviderImages({
    kind: 'banner',
    ...providerImageDependencies,
  });
  const downloadGameCovers = createDownloadProviderImages({
    kind: 'cover',
    ...providerImageDependencies,
  });
  const findCurrentSteamFolder = (): Promise<string | undefined> =>
    developmentStores.steamFolder === undefined
      ? findSteamFolder()
      : Promise.resolve(developmentStores.steamFolder);
  const achievements = new SqliteAchievementRepository(database);
  const steamAchievementFiles = new FileSystemSteamAchievementFiles(findCurrentSteamFolder);
  const syncAchievements = createSyncAchievements({
    achievements,
    steamAchievementFiles,
    catalog: createSteamWebAchievementCatalog(),
    games,
    events: rendererLibraryEvents,
    clock,
  });
  // The rest waits for the metadata, which tells where each banner is and the full name of each game.
  function syncProviderDataInBackground(): void {
    void syncGameMetadata()
      .catch((error: unknown) => {
        // Only the message: the failed request carries the RAWG key in its query.
        log.warn('Game metadata could not be synced', messageOf(error));
      })
      .then(downloadGameBanners)
      .catch((error: unknown) => {
        log.warn('Game banners could not be downloaded', messageOf(error));
      })
      .then(syncGameCovers)
      .catch((error: unknown) => {
        // Only the message: the failed request carries the IGDB credentials.
        log.warn('Game covers could not be synced', messageOf(error));
      })
      .then(downloadGameCovers)
      .catch((error: unknown) => {
        log.warn('Game covers could not be downloaded', messageOf(error));
      })
      .then(syncAchievements)
      .catch((error: unknown) => {
        log.warn('Achievements could not be synced', messageOf(error));
      });
  }

  // Every change to the library may bring games that have no metadata or images yet.
  const events: LibraryEvents = {
    scanProgressed: progress => {
      rendererLibraryEvents.scanProgressed(progress);
    },
    libraryChanged: () => {
      rendererLibraryEvents.libraryChanged();
      syncProviderDataInBackground();
    },
  };

  const isSharedFolder = createIsSharedFolder({
    libraryFolders,
    systemFolderPaths: listSystemFolders(),
  });
  const playtime = await createPlaytimeTracker(database, isSharedFolder);

  const gogRegistry = await openGogRegistry();
  const syncStoreLibrary = createSyncStoreLibrary({
    storeLibraries: {
      steam: new FileSystemSteamLibrary(findCurrentSteamFolder),
      epic: new FileSystemEpicLibrary(
        developmentStores.epicManifestsFolder ?? findEpicManifestsFolder(),
      ),
      gog: new RegistryGogLibrary(gogRegistry),
    },
    games,
    events,
    clock,
  });

  const applicationUpdates = new ApplicationUpdates({
    updater: new ElectronApplicationUpdater(),
    events: rendererApplicationUpdateEvents,
    updateFailed: error => {
      log.warn('Estante could not be updated', messageOf(error));
    },
    isAnyGameRunning: () => playtime !== undefined && playtime.runningGameIds().length > 0,
  });

  function syncStoreLibrariesInBackground(): void {
    for (const store of onlineStores) {
      syncStoreLibrary(store).catch((error: unknown) => {
        log.warn(`The ${store} library could not be synced`, messageOf(error));
      });
    }
  }

  registerRequestHandlers({
    applicationUpdates,
    isSharedFolder,
    libraryFolders,
    games,
    metadata,
    metadataProviders,
    apiKeys,
    coverProvider,
    coverProviderCredentials,
    settings,
    loginItem,
    playSessions: new SqlitePlaySessionRepository(database),
    launchers: {
      local: new DetachedProcessGameLauncher(),
      steam: new SteamProtocolGameLauncher(),
      epic: new EpicProtocolGameLauncher(),
      gog: new GogGameLauncher(gogRegistry),
    },
    playtime,
    achievements,
    steamAchievementFiles,
    fileExplorer: new ShellFileExplorer(),
    edits: new SqliteGameEditRepository(database),
    collections: new SqliteGameCollectionRepository(database),
    images,
    imageFiles,
    chosenImages: new NativeImageChosenImageReader(),
    webBrowser: new ShellWebBrowser(),
    events,
    clock,
    developmentServerUrl,
    currentMessages,
    languageChosen: showChosenLanguage,
    backups: new SqliteLibraryBackups(database, {
      imagesFolderPath,
      migrationsFolder,
      temporaryFolderPath: userDataPath,
      replacedLibraryPath: join(userDataPath, 'replaced-library.estante'),
    }),
    // The backup may come from another computer, with other games installed and another language.
    libraryRestored: () => {
      events.libraryChanged();
      syncStoreLibrariesInBackground();
      showChosenLanguage();
    },
    syncStoreLibrary,
    scanLibraryFolder: createScanLibraryFolder({
      libraryFolders,
      games,
      clock,
      scanner: new WorkerLibraryFolderScanner(join(__dirname, 'worker.js')),
      events,
    }),
  });

  function openMainWindow(isShownWhenReady: boolean): BrowserWindow {
    const window = createMainWindow({
      developmentServerUrl,
      language: currentLanguage(),
      isShownWhenReady,
    });
    hideOnClose(window, () => keepsRunningInTray(settings));
    // Windows does not emit before-quit when it shuts down or signs out, so the sessions are saved here.
    window.on('session-end', () => {
      playtime?.stop();
    });
    return window;
  }

  let mainWindow = openMainWindow(!process.argv.includes(START_IN_TRAY_ARGUMENT));

  function showMainWindow(): void {
    if (mainWindow.isDestroyed()) {
      mainWindow = openMainWindow(true);
    } else {
      bringToFront(mainWindow);
    }
  }

  // Referenced until quitting: a tray nothing refers to is garbage collected and vanishes.
  const systemTray = createSystemTray(showMainWindow, currentMessages());

  let shownLanguage = currentLanguage();

  function showChosenLanguage(): void {
    const language = currentLanguage();
    if (language === shownLanguage) {
      return;
    }
    shownLanguage = language;
    systemTray.showIn(currentMessages());
    void loadInterface(mainWindow, {developmentServerUrl, language});
  }

  app.on('before-quit', () => {
    playtime?.stop();
    systemTray.destroy();
  });
  app.on('second-instance', showMainWindow);
  app.on('activate', showMainWindow);
  syncStoreLibrariesInBackground();
  syncProviderDataInBackground();
  void applicationUpdates.check();
  setInterval(() => {
    void applicationUpdates.check();
  }, UPDATE_CHECK_INTERVAL_IN_MILLISECONDS);
}

function stopWithError(error: unknown): void {
  log.error('Estante could not start', error);
  // The chosen language is in the database, which may be what failed.
  const {databaseError} = mainProcessMessages[closestInterfaceLanguage(systemLocales())];
  dialog.showErrorBox(databaseError.title, databaseError.detail);
  app.exit(1);
}

if (app.requestSingleInstanceLock()) {
  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
      app.quit();
    }
  });
  start().catch(stopWithError);
} else {
  app.quit();
}
