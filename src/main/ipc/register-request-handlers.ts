import {app, BrowserWindow, dialog, ipcMain, type IpcMainInvokeEvent} from 'electron';
import log from 'electron-log/main';
import {join} from 'node:path';
import type {ChosenImageKind} from '../../shared/model/game';
import type {RequestChannel} from '../../shared/contract/request-channel';
import {requestChannels} from '../../shared/contract/request-channels';
import {failure, success, type Result} from '../../shared/result';
import {
  addLibraryFolder,
  type AddLibraryFolderDependencies,
} from '../application/add-library-folder';
import type {ApplicationUpdates} from '../application/application-updates';
import {addGameExecutable} from '../application/add-game-executable';
import {changeGameExecutable} from '../application/change-game-executable';
import {chooseProviderGame} from '../application/choose-provider-game';
import {
  removeCoverProviderCredentials,
  saveCoverProviderCredentials,
} from '../application/cover-provider-credentials';
import {chooseGameImage, removeChosenGameImage} from '../application/chosen-game-image';
import {editGameInformation} from '../application/edit-game-information';
import {
  listGameAchievements,
  markAchievement,
  revealAchievement,
} from '../application/game-achievements';
import {
  createGameCollection,
  removeGameCollection,
  renameGameCollection,
  setGameInCollection,
} from '../application/game-collections';
import {createLaunchGame} from '../application/launch-game';
import type {PlaytimeTracker} from '../application/playtime-tracker';
import {openGameSourcePage} from '../application/open-game-source-page';
import type {IsSharedFolder} from '../application/shared-folders';
import {removeLibraryFolder} from '../application/remove-library-folder';
import {restoreLibraryBackup} from '../application/restore-library-backup';
import {
  removeMetadataProviderApiKey,
  saveMetadataProviderApiKey,
} from '../application/save-metadata-provider-api-key';
import type {ScanLibraryFolder} from '../application/scan-library-folder';
import {searchProviderGames} from '../application/search-provider-games';
import {setFavoriteGame} from '../application/set-favorite-game';
import {setGameInLibrary} from '../application/set-game-in-library';
import {showGameInFolder} from '../application/show-game-in-folder';
import type {SyncStoreLibrary} from '../application/sync-store-library';
import {changeSystemSettings, readSystemSettings} from '../application/system-settings';
import type {MainProcessMessages} from '../messages';
import type {AchievementRepository} from '../ports/achievement-repository';
import type {ApiKeyStore} from '../ports/api-key-store';
import type {CoverProviderAccess} from '../ports/cover-provider-access';
import type {CoverProviderCredentialsStore} from '../ports/cover-provider-credentials-store';
import type {ChosenImageReader} from '../ports/chosen-image-reader';
import type {FileExplorer} from '../ports/file-explorer';
import type {GameCollectionRepository} from '../ports/game-collection-repository';
import type {GameEditRepository} from '../ports/game-edit-repository';
import type {GameImageRepository} from '../ports/game-image-repository';
import type {GameMetadataRepository} from '../ports/game-metadata-repository';
import type {GameLaunchers} from '../ports/game-launcher';
import type {GameRepository} from '../ports/game-repository';
import type {ImageFileStore} from '../ports/image-file-store';
import type {LibraryBackups} from '../ports/library-backups';
import type {LibraryEvents} from '../ports/library-events';
import type {LoginItem} from '../ports/login-item';
import type {MetadataProviderAccess} from '../ports/metadata-provider-access';
import type {PlaySessionRepository} from '../ports/play-session-repository';
import type {SettingRepository} from '../ports/setting-repository';
import type {SteamAchievementFiles} from '../ports/steam-achievement-files';
import type {WebBrowser} from '../ports/web-browser';
import {createRequestHandler, type RequestImplementation} from './create-request-handler';
import {isTrustedSender} from './is-trusted-sender';

// Electron names the keys as its accelerators do: https://www.electronjs.org/docs/latest/api/accelerator
const EDITING_KEY_CODES = {ArrowLeft: 'Left', ArrowRight: 'Right', Backspace: 'Backspace'} as const;

export interface RequestHandlerDependencies extends AddLibraryFolderDependencies {
  readonly games: GameRepository;
  readonly playSessions: PlaySessionRepository;
  readonly launchers: GameLaunchers;
  readonly playtime: PlaytimeTracker | undefined;
  readonly fileExplorer: FileExplorer;
  readonly edits: GameEditRepository;
  readonly collections: GameCollectionRepository;
  readonly achievements: AchievementRepository;
  readonly steamAchievementFiles: SteamAchievementFiles;
  readonly images: GameImageRepository;
  readonly imageFiles: ImageFileStore;
  readonly chosenImages: ChosenImageReader;
  readonly metadata: GameMetadataRepository;
  readonly metadataProviders: MetadataProviderAccess;
  readonly apiKeys: ApiKeyStore;
  readonly coverProvider: CoverProviderAccess;
  readonly coverProviderCredentials: CoverProviderCredentialsStore;
  readonly settings: SettingRepository;
  readonly loginItem: LoginItem;
  readonly applicationUpdates: ApplicationUpdates;
  readonly isSharedFolder: IsSharedFolder;
  readonly webBrowser: WebBrowser;
  readonly events: LibraryEvents;
  readonly scanLibraryFolder: ScanLibraryFolder;
  readonly syncStoreLibrary: SyncStoreLibrary;
  readonly developmentServerUrl: string | undefined;
  readonly currentMessages: () => MainProcessMessages;
  readonly languageChosen: () => void;
  readonly backups: LibraryBackups;
  readonly libraryRestored: () => void;
}

async function showOpenDialog(
  event: IpcMainInvokeEvent,
  options: Electron.OpenDialogOptions,
): Promise<string | undefined> {
  const ownerWindow = BrowserWindow.fromWebContents(event.sender);
  const selection =
    ownerWindow === null
      ? await dialog.showOpenDialog(options)
      : await dialog.showOpenDialog(ownerWindow, options);
  return selection.canceled ? undefined : selection.filePaths[0];
}

function chooseFolder(
  event: IpcMainInvokeEvent,
  {folderPicker}: MainProcessMessages,
): Promise<string | undefined> {
  return showOpenDialog(event, {
    title: folderPicker.title,
    buttonLabel: folderPicker.confirm,
    properties: ['openDirectory'],
  });
}

function chooseImageFile(
  event: IpcMainInvokeEvent,
  kind: ChosenImageKind,
  {imagePicker}: MainProcessMessages,
): Promise<string | undefined> {
  return showOpenDialog(event, {
    title: imagePicker.titles[kind],
    buttonLabel: imagePicker.confirm,
    properties: ['openFile'],
    filters: [{name: imagePicker.fileTypeName, extensions: ['jpg', 'jpeg', 'png']}],
  });
}

function chooseExecutable(
  event: IpcMainInvokeEvent,
  {
    title,
    buttonLabel,
    fileTypeName,
    defaultPath,
  }: {title: string; buttonLabel: string; fileTypeName: string; defaultPath?: string},
): Promise<string | undefined> {
  return showOpenDialog(event, {
    title,
    buttonLabel,
    ...(defaultPath === undefined ? {} : {defaultPath}),
    properties: ['openFile'],
    filters: [{name: fileTypeName, extensions: ['exe']}],
  });
}

const BACKUP_FILE_EXTENSION = 'estante';

function chooseBackupFile(
  event: IpcMainInvokeEvent,
  {backupPicker}: MainProcessMessages,
): Promise<string | undefined> {
  return showOpenDialog(event, {
    title: backupPicker.openTitle,
    buttonLabel: backupPicker.openConfirm,
    properties: ['openFile'],
    filters: [{name: backupPicker.fileTypeName, extensions: [BACKUP_FILE_EXTENSION]}],
  });
}

async function chooseNewBackupFile(
  event: IpcMainInvokeEvent,
  {backupPicker}: MainProcessMessages,
  now: Date,
): Promise<string | undefined> {
  // Swedish writes dates as 2026-12-28, which sorts by name and is valid in a file name.
  const day = new Intl.DateTimeFormat('sv-SE').format(now);
  const options: Electron.SaveDialogOptions = {
    title: backupPicker.saveTitle,
    buttonLabel: backupPicker.saveConfirm,
    defaultPath: join(app.getPath('documents'), `Estante ${day}.${BACKUP_FILE_EXTENSION}`),
    filters: [{name: backupPicker.fileTypeName, extensions: [BACKUP_FILE_EXTENSION]}],
  };
  const ownerWindow = BrowserWindow.fromWebContents(event.sender);
  const selection =
    ownerWindow === null
      ? await dialog.showSaveDialog(options)
      : await dialog.showSaveDialog(ownerWindow, options);
  return selection.canceled ? undefined : selection.filePath;
}

const API_KEY_PAGES = {rawg: 'https://rawg.io/apidocs'} as const;
const COVER_PROVIDER_CREDENTIALS_PAGE = 'https://dev.twitch.tv/console/apps/create';

async function reachingProvider<Value, ErrorCode extends string>(
  request: () => Promise<Result<Value, ErrorCode>>,
): Promise<Result<Value, ErrorCode | 'providerUnreachable'>> {
  try {
    return await request();
  } catch (error) {
    // Only the message: the failed request carries the provider's credentials.
    log.warn('The provider could not be reached', error instanceof Error ? error.message : error);
    return failure('providerUnreachable');
  }
}

export function registerRequestHandlers(dependencies: RequestHandlerDependencies): void {
  const {
    libraryFolders,
    games,
    playSessions,
    launchers,
    playtime,
    fileExplorer,
    edits,
    collections,
    images,
    imageFiles,
    chosenImages,
    metadata,
    metadataProviders,
    apiKeys,
    coverProvider,
    coverProviderCredentials,
    settings,
    loginItem,
    applicationUpdates,
    webBrowser,
    events,
    clock,
    scanLibraryFolder,
    syncStoreLibrary,
    developmentServerUrl,
    currentMessages,
    languageChosen,
    backups,
  } = dependencies;

  function scanInBackground(libraryFolderId: number): void {
    scanLibraryFolder(libraryFolderId).catch((error: unknown) => {
      log.error(`Scanning library folder ${String(libraryFolderId)} failed`, error);
    });
  }

  function handle<Channel extends RequestChannel>(
    channel: Channel,
    implementation: RequestImplementation<Channel, IpcMainInvokeEvent>,
  ): void {
    const handler = createRequestHandler(channel, implementation);
    ipcMain.handle(channel.name, (event, rawRequest: unknown) => {
      if (!isTrustedSender(event.senderFrame?.url, developmentServerUrl)) {
        throw new Error(`Rejected ${channel.name} from an untrusted sender`);
      }
      return handler(rawRequest, event);
    });
  }

  handle(requestChannels.getApplicationInformation, () => ({version: app.getVersion()}));

  handle(requestChannels.addLibraryFolder, async (request, event) => {
    const folderPath = await chooseFolder(event, currentMessages());
    if (folderPath === undefined) {
      return failure('selectionCancelled');
    }
    const result = addLibraryFolder(dependencies, folderPath);
    if (result.ok) {
      scanInBackground(result.value.id);
    }
    return result;
  });

  handle(requestChannels.listLibraryFolders, () => libraryFolders.list());

  handle(requestChannels.scanLibraryFolder, ({libraryFolderId}) =>
    scanLibraryFolder(libraryFolderId),
  );

  handle(requestChannels.removeLibraryFolder, ({libraryFolderId}) =>
    removeLibraryFolder({libraryFolders, events}, libraryFolderId),
  );

  handle(requestChannels.syncStoreLibrary, ({store}) => syncStoreLibrary(store));

  handle(requestChannels.listGames, () => games.list());

  handle(requestChannels.getPlayHistory, () => ({
    sessions: playSessions.list(),
    games: games.listPlayed(),
  }));

  const launchGame = createLaunchGame({games, launchers, playtime});
  handle(requestChannels.launchGame, ({gameId}) => launchGame(gameId));

  handle(requestChannels.listRunningGames, () => playtime?.runningGameIds() ?? []);

  handle(requestChannels.getSystemSettings, () => readSystemSettings({settings, loginItem}));

  handle(requestChannels.changeSystemSettings, settingsChange => {
    const systemSettings = changeSystemSettings({settings, loginItem}, settingsChange);
    if (settingsChange.language !== undefined) {
      languageChosen();
    }
    return systemSettings;
  });

  handle(requestChannels.saveLibraryBackup, async (request, event) => {
    const now = clock();
    const filePath = await chooseNewBackupFile(event, currentMessages(), now);
    if (filePath === undefined) {
      return failure('selectionCancelled');
    }
    try {
      await backups.save(filePath, now);
      return success(undefined);
    } catch (error) {
      log.error('The backup could not be saved', error);
      return failure('backupNotSaved');
    }
  });

  // Kept here, so the window can only restore a file the user chose.
  let chosenBackupPath: string | undefined;

  handle(requestChannels.chooseLibraryBackup, async (request, event) => {
    chosenBackupPath = await chooseBackupFile(event, currentMessages());
    return chosenBackupPath === undefined
      ? failure('selectionCancelled')
      : backups.read(chosenBackupPath);
  });

  handle(requestChannels.restoreLibraryBackup, async () => {
    if (chosenBackupPath === undefined) {
      return failure('backupNotRestored');
    }
    try {
      return await restoreLibraryBackup(dependencies, chosenBackupPath);
    } catch (error) {
      log.error('The backup could not be restored', error);
      return failure('backupNotRestored');
    }
  });

  handle(requestChannels.getApplicationUpdate, () => applicationUpdates.current());

  handle(requestChannels.checkForApplicationUpdate, () => {
    void applicationUpdates.check();
    return undefined;
  });

  handle(requestChannels.installApplicationUpdate, () => applicationUpdates.install());

  handle(requestChannels.addGameExecutable, async (request, event) => {
    const {executablePicker} = currentMessages();
    const executablePath = await chooseExecutable(event, {
      title: executablePicker.title,
      buttonLabel: executablePicker.confirm,
      fileTypeName: executablePicker.fileTypeName,
    });
    if (executablePath === undefined) {
      return failure('selectionCancelled');
    }
    return addGameExecutable(dependencies, executablePath);
  });

  handle(requestChannels.changeGameExecutable, async ({gameId}, event) => {
    const launchDetails = games.findLaunchDetails(gameId);
    if (launchDetails?.store !== 'local') {
      return failure('unknownGame');
    }
    const {executablePicker} = currentMessages();
    const executablePath = await chooseExecutable(event, {
      title: executablePicker.changeTitle,
      buttonLabel: executablePicker.changeConfirm,
      fileTypeName: executablePicker.fileTypeName,
      defaultPath: launchDetails.executablePath,
    });
    if (executablePath === undefined) {
      return failure('selectionCancelled');
    }
    return changeGameExecutable({games, events}, gameId, executablePath);
  });

  handle(requestChannels.editGameInformation, ({gameId, information, launchArguments}) =>
    editGameInformation({games, edits, events}, gameId, information, launchArguments),
  );

  handle(requestChannels.chooseGameImage, async ({gameId, kind}, event) => {
    const imagePath = await chooseImageFile(event, kind, currentMessages());
    if (imagePath === undefined) {
      return failure('selectionCancelled');
    }
    return chooseGameImage(
      {games, images, chosenImages, files: imageFiles, events, clock},
      gameId,
      kind,
      imagePath,
    );
  });

  handle(requestChannels.removeChosenGameImage, ({gameId, kind}) =>
    removeChosenGameImage({games, images, files: imageFiles, events}, gameId, kind),
  );

  handle(requestChannels.showGameInFolder, ({gameId}) =>
    showGameInFolder({games, fileExplorer}, gameId),
  );

  handle(requestChannels.removeGame, ({gameId}) =>
    setGameInLibrary({games, events}, gameId, false),
  );

  handle(requestChannels.restoreGame, ({gameId}) =>
    setGameInLibrary({games, events}, gameId, true),
  );

  handle(requestChannels.setFavoriteGame, ({gameId, isFavorite}) =>
    setFavoriteGame({games, events}, gameId, isFavorite),
  );

  handle(requestChannels.listGameCollections, () => collections.list());

  handle(requestChannels.createGameCollection, ({name, gameId}) =>
    createGameCollection({collections, events, clock}, name, gameId),
  );

  handle(requestChannels.renameGameCollection, ({collectionId, name}) =>
    renameGameCollection({collections, events}, collectionId, name),
  );

  handle(requestChannels.removeGameCollection, ({collectionId}) =>
    removeGameCollection({collections, events}, collectionId),
  );

  handle(requestChannels.setGameInCollection, ({collectionId, gameId, isInCollection}) =>
    setGameInCollection({collections, events}, collectionId, gameId, isInCollection),
  );

  handle(requestChannels.openGameSourcePage, ({gameId, provider}) =>
    openGameSourcePage({metadata, webBrowser}, gameId, provider),
  );

  handle(requestChannels.searchProviderGames, ({provider, query}) =>
    reachingProvider(() => searchProviderGames({metadataProviders}, provider, query)),
  );

  handle(requestChannels.chooseProviderGame, ({gameId, provider, providerGameId}) =>
    reachingProvider(() =>
      chooseProviderGame(
        {games, metadata, metadataProviders, events, clock},
        gameId,
        provider,
        providerGameId,
      ),
    ),
  );

  handle(requestChannels.listAchievements, ({gameId}) =>
    listGameAchievements(dependencies, gameId),
  );

  handle(requestChannels.revealAchievement, ({gameId, achievementId, isRevealed}) =>
    revealAchievement(dependencies, gameId, achievementId, isRevealed),
  );

  handle(requestChannels.markAchievement, ({gameId, achievementId, isMarked}) =>
    markAchievement(dependencies, gameId, achievementId, isMarked),
  );

  handle(requestChannels.getMetadataProviderSettings, () => ({
    hasApiKey: metadataProviders.current() !== undefined,
  }));

  handle(requestChannels.saveMetadataProviderApiKey, ({provider, apiKey}) =>
    reachingProvider(() =>
      saveMetadataProviderApiKey({metadataProviders, apiKeys, events}, provider, apiKey),
    ),
  );

  handle(requestChannels.removeMetadataProviderApiKey, async ({provider}) => {
    await removeMetadataProviderApiKey({metadataProviders, apiKeys, events}, provider);
    return undefined;
  });

  handle(requestChannels.openMetadataProviderApiKeyPage, async ({provider}) => {
    await webBrowser.open(API_KEY_PAGES[provider]);
    return undefined;
  });

  handle(requestChannels.getCoverProviderSettings, () => ({
    hasCredentials: coverProvider.current() !== undefined,
  }));

  handle(requestChannels.saveCoverProviderCredentials, credentials =>
    reachingProvider(() => saveCoverProviderCredentials(dependencies, credentials)),
  );

  handle(requestChannels.removeCoverProviderCredentials, async () => {
    await removeCoverProviderCredentials({coverProvider, coverProviderCredentials});
    return undefined;
  });

  handle(requestChannels.openCoverProviderCredentialsPage, async () => {
    await webBrowser.open(COVER_PROVIDER_CREDENTIALS_PAGE);
    return undefined;
  });

  handle(requestChannels.insertText, async ({text}, {sender}) => {
    await sender.insertText(text);
    return undefined;
  });

  handle(requestChannels.pressEditingKey, ({key}, {sender}) => {
    const keyCode = EDITING_KEY_CODES[key];
    sender.sendInputEvent({type: 'keyDown', keyCode});
    sender.sendInputEvent({type: 'keyUp', keyCode});
    return undefined;
  });
}
