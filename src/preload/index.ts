import {contextBridge, ipcRenderer} from 'electron';
import {eventChannelNames, requestChannelNames} from '../shared/contract/channel-names';
import type {EstanteApi} from '../shared/contract/estante-api';
import type {ApplicationUpdate} from '../shared/model/application-update';
import type {LibraryScanProgress} from '../shared/model/library-folder';

function request<Response>(channelName: string, payload?: unknown): Promise<Response> {
  return ipcRenderer.invoke(channelName, payload) as Promise<Response>;
}

function subscribe(channelName: string, listener: (payload: unknown) => void): () => void {
  const handler = (event: Electron.IpcRendererEvent, payload: unknown): void => {
    listener(payload);
  };
  ipcRenderer.on(channelName, handler);
  return () => {
    ipcRenderer.removeListener(channelName, handler);
  };
}

const estanteApi: EstanteApi = {
  getApplicationInformation: () => request(requestChannelNames.getApplicationInformation),
  addLibraryFolder: () => request(requestChannelNames.addLibraryFolder),
  listLibraryFolders: () => request(requestChannelNames.listLibraryFolders),
  scanLibraryFolder: scanRequest => request(requestChannelNames.scanLibraryFolder, scanRequest),
  removeLibraryFolder: removeRequest =>
    request(requestChannelNames.removeLibraryFolder, removeRequest),
  syncStoreLibrary: syncRequest => request(requestChannelNames.syncStoreLibrary, syncRequest),
  listGames: () => request(requestChannelNames.listGames),
  getPlayHistory: () => request(requestChannelNames.getPlayHistory),
  launchGame: launchRequest => request(requestChannelNames.launchGame, launchRequest),
  addGameExecutable: () => request(requestChannelNames.addGameExecutable),
  changeGameExecutable: gameRequest =>
    request(requestChannelNames.changeGameExecutable, gameRequest),
  editGameInformation: editRequest => request(requestChannelNames.editGameInformation, editRequest),
  chooseGameImage: imageRequest => request(requestChannelNames.chooseGameImage, imageRequest),
  removeChosenGameImage: imageRequest =>
    request(requestChannelNames.removeChosenGameImage, imageRequest),
  showGameInFolder: gameRequest => request(requestChannelNames.showGameInFolder, gameRequest),
  removeGame: gameRequest => request(requestChannelNames.removeGame, gameRequest),
  restoreGame: gameRequest => request(requestChannelNames.restoreGame, gameRequest),
  setFavoriteGame: favoriteRequest => request(requestChannelNames.setFavoriteGame, favoriteRequest),
  listGameCollections: () => request(requestChannelNames.listGameCollections),
  createGameCollection: collectionRequest =>
    request(requestChannelNames.createGameCollection, collectionRequest),
  renameGameCollection: collectionRequest =>
    request(requestChannelNames.renameGameCollection, collectionRequest),
  removeGameCollection: collectionRequest =>
    request(requestChannelNames.removeGameCollection, collectionRequest),
  setGameInCollection: collectionRequest =>
    request(requestChannelNames.setGameInCollection, collectionRequest),
  openGameSourcePage: sourcePageRequest =>
    request(requestChannelNames.openGameSourcePage, sourcePageRequest),
  searchProviderGames: searchRequest =>
    request(requestChannelNames.searchProviderGames, searchRequest),
  chooseProviderGame: choiceRequest =>
    request(requestChannelNames.chooseProviderGame, choiceRequest),
  listAchievements: gameRequest => request(requestChannelNames.listAchievements, gameRequest),
  revealAchievement: revealRequest => request(requestChannelNames.revealAchievement, revealRequest),
  markAchievement: markRequest => request(requestChannelNames.markAchievement, markRequest),
  getMetadataProviderSettings: providerRequest =>
    request(requestChannelNames.getMetadataProviderSettings, providerRequest),
  saveMetadataProviderApiKey: apiKeyRequest =>
    request(requestChannelNames.saveMetadataProviderApiKey, apiKeyRequest),
  removeMetadataProviderApiKey: providerRequest =>
    request(requestChannelNames.removeMetadataProviderApiKey, providerRequest),
  openMetadataProviderApiKeyPage: providerRequest =>
    request(requestChannelNames.openMetadataProviderApiKeyPage, providerRequest),
  getCoverProviderSettings: () => request(requestChannelNames.getCoverProviderSettings),
  saveCoverProviderCredentials: credentials =>
    request(requestChannelNames.saveCoverProviderCredentials, credentials),
  removeCoverProviderCredentials: () => request(requestChannelNames.removeCoverProviderCredentials),
  openCoverProviderCredentialsPage: () =>
    request(requestChannelNames.openCoverProviderCredentialsPage),
  listRunningGames: () => request(requestChannelNames.listRunningGames),
  getSystemSettings: () => request(requestChannelNames.getSystemSettings),
  changeSystemSettings: settingsChange =>
    request(requestChannelNames.changeSystemSettings, settingsChange),
  saveLibraryBackup: () => request(requestChannelNames.saveLibraryBackup),
  chooseLibraryBackup: () => request(requestChannelNames.chooseLibraryBackup),
  restoreLibraryBackup: () => request(requestChannelNames.restoreLibraryBackup),
  getApplicationUpdate: () => request(requestChannelNames.getApplicationUpdate),
  checkForApplicationUpdate: () => request(requestChannelNames.checkForApplicationUpdate),
  installApplicationUpdate: () => request(requestChannelNames.installApplicationUpdate),
  insertText: textRequest => request(requestChannelNames.insertText, textRequest),
  pressEditingKey: keyRequest => request(requestChannelNames.pressEditingKey, keyRequest),
  onLibraryChanged: listener =>
    subscribe(eventChannelNames.libraryChanged, () => {
      listener();
    }),
  // The main process validates every event payload against its schema before sending it.
  onScanProgressed: listener =>
    subscribe(eventChannelNames.scanProgressed, payload => {
      listener(payload as LibraryScanProgress);
    }),
  onRunningGamesChanged: listener =>
    subscribe(eventChannelNames.runningGamesChanged, payload => {
      listener(payload as number[]);
    }),
  onApplicationUpdateChanged: listener =>
    subscribe(eventChannelNames.applicationUpdateChanged, payload => {
      listener(payload as ApplicationUpdate);
    }),
};

contextBridge.exposeInMainWorld('estante', estanteApi);
