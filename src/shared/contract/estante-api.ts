import type {PayloadOf, eventChannels} from './event-channels';
import type {RequestOf, ResponseOf} from './request-channel';
import type {requestChannels} from './request-channels';

type RequestChannels = typeof requestChannels;

type Unsubscribe = () => void;

export interface EstanteApi {
  getApplicationInformation(): Promise<ResponseOf<RequestChannels['getApplicationInformation']>>;
  addLibraryFolder(): Promise<ResponseOf<RequestChannels['addLibraryFolder']>>;
  listLibraryFolders(): Promise<ResponseOf<RequestChannels['listLibraryFolders']>>;
  scanLibraryFolder(
    request: RequestOf<RequestChannels['scanLibraryFolder']>,
  ): Promise<ResponseOf<RequestChannels['scanLibraryFolder']>>;
  removeLibraryFolder(
    request: RequestOf<RequestChannels['removeLibraryFolder']>,
  ): Promise<ResponseOf<RequestChannels['removeLibraryFolder']>>;
  syncStoreLibrary(
    request: RequestOf<RequestChannels['syncStoreLibrary']>,
  ): Promise<ResponseOf<RequestChannels['syncStoreLibrary']>>;
  listGames(): Promise<ResponseOf<RequestChannels['listGames']>>;
  getPlayHistory(): Promise<ResponseOf<RequestChannels['getPlayHistory']>>;
  launchGame(
    request: RequestOf<RequestChannels['launchGame']>,
  ): Promise<ResponseOf<RequestChannels['launchGame']>>;
  addGameExecutable(): Promise<ResponseOf<RequestChannels['addGameExecutable']>>;
  changeGameExecutable(
    request: RequestOf<RequestChannels['changeGameExecutable']>,
  ): Promise<ResponseOf<RequestChannels['changeGameExecutable']>>;
  editGameInformation(
    request: RequestOf<RequestChannels['editGameInformation']>,
  ): Promise<ResponseOf<RequestChannels['editGameInformation']>>;
  chooseGameImage(
    request: RequestOf<RequestChannels['chooseGameImage']>,
  ): Promise<ResponseOf<RequestChannels['chooseGameImage']>>;
  removeChosenGameImage(
    request: RequestOf<RequestChannels['removeChosenGameImage']>,
  ): Promise<ResponseOf<RequestChannels['removeChosenGameImage']>>;
  showGameInFolder(
    request: RequestOf<RequestChannels['showGameInFolder']>,
  ): Promise<ResponseOf<RequestChannels['showGameInFolder']>>;
  removeGame(
    request: RequestOf<RequestChannels['removeGame']>,
  ): Promise<ResponseOf<RequestChannels['removeGame']>>;
  restoreGame(
    request: RequestOf<RequestChannels['restoreGame']>,
  ): Promise<ResponseOf<RequestChannels['restoreGame']>>;
  setFavoriteGame(
    request: RequestOf<RequestChannels['setFavoriteGame']>,
  ): Promise<ResponseOf<RequestChannels['setFavoriteGame']>>;
  listGameCollections(): Promise<ResponseOf<RequestChannels['listGameCollections']>>;
  createGameCollection(
    request: RequestOf<RequestChannels['createGameCollection']>,
  ): Promise<ResponseOf<RequestChannels['createGameCollection']>>;
  renameGameCollection(
    request: RequestOf<RequestChannels['renameGameCollection']>,
  ): Promise<ResponseOf<RequestChannels['renameGameCollection']>>;
  removeGameCollection(
    request: RequestOf<RequestChannels['removeGameCollection']>,
  ): Promise<ResponseOf<RequestChannels['removeGameCollection']>>;
  setGameInCollection(
    request: RequestOf<RequestChannels['setGameInCollection']>,
  ): Promise<ResponseOf<RequestChannels['setGameInCollection']>>;
  openGameSourcePage(
    request: RequestOf<RequestChannels['openGameSourcePage']>,
  ): Promise<ResponseOf<RequestChannels['openGameSourcePage']>>;
  searchProviderGames(
    request: RequestOf<RequestChannels['searchProviderGames']>,
  ): Promise<ResponseOf<RequestChannels['searchProviderGames']>>;
  chooseProviderGame(
    request: RequestOf<RequestChannels['chooseProviderGame']>,
  ): Promise<ResponseOf<RequestChannels['chooseProviderGame']>>;
  listAchievements(
    request: RequestOf<RequestChannels['listAchievements']>,
  ): Promise<ResponseOf<RequestChannels['listAchievements']>>;
  revealAchievement(
    request: RequestOf<RequestChannels['revealAchievement']>,
  ): Promise<ResponseOf<RequestChannels['revealAchievement']>>;
  markAchievement(
    request: RequestOf<RequestChannels['markAchievement']>,
  ): Promise<ResponseOf<RequestChannels['markAchievement']>>;
  getMetadataProviderSettings(
    request: RequestOf<RequestChannels['getMetadataProviderSettings']>,
  ): Promise<ResponseOf<RequestChannels['getMetadataProviderSettings']>>;
  saveMetadataProviderApiKey(
    request: RequestOf<RequestChannels['saveMetadataProviderApiKey']>,
  ): Promise<ResponseOf<RequestChannels['saveMetadataProviderApiKey']>>;
  removeMetadataProviderApiKey(
    request: RequestOf<RequestChannels['removeMetadataProviderApiKey']>,
  ): Promise<ResponseOf<RequestChannels['removeMetadataProviderApiKey']>>;
  openMetadataProviderApiKeyPage(
    request: RequestOf<RequestChannels['openMetadataProviderApiKeyPage']>,
  ): Promise<ResponseOf<RequestChannels['openMetadataProviderApiKeyPage']>>;
  getCoverProviderSettings(): Promise<ResponseOf<RequestChannels['getCoverProviderSettings']>>;
  saveCoverProviderCredentials(
    request: RequestOf<RequestChannels['saveCoverProviderCredentials']>,
  ): Promise<ResponseOf<RequestChannels['saveCoverProviderCredentials']>>;
  removeCoverProviderCredentials(): Promise<
    ResponseOf<RequestChannels['removeCoverProviderCredentials']>
  >;
  openCoverProviderCredentialsPage(): Promise<
    ResponseOf<RequestChannels['openCoverProviderCredentialsPage']>
  >;
  listRunningGames(): Promise<ResponseOf<RequestChannels['listRunningGames']>>;
  getSystemSettings(): Promise<ResponseOf<RequestChannels['getSystemSettings']>>;
  changeSystemSettings(
    request: RequestOf<RequestChannels['changeSystemSettings']>,
  ): Promise<ResponseOf<RequestChannels['changeSystemSettings']>>;
  saveLibraryBackup(): Promise<ResponseOf<RequestChannels['saveLibraryBackup']>>;
  chooseLibraryBackup(): Promise<ResponseOf<RequestChannels['chooseLibraryBackup']>>;
  restoreLibraryBackup(): Promise<ResponseOf<RequestChannels['restoreLibraryBackup']>>;
  getApplicationUpdate(): Promise<ResponseOf<RequestChannels['getApplicationUpdate']>>;
  checkForApplicationUpdate(): Promise<ResponseOf<RequestChannels['checkForApplicationUpdate']>>;
  installApplicationUpdate(): Promise<ResponseOf<RequestChannels['installApplicationUpdate']>>;
  insertText(
    request: RequestOf<RequestChannels['insertText']>,
  ): Promise<ResponseOf<RequestChannels['insertText']>>;
  pressEditingKey(
    request: RequestOf<RequestChannels['pressEditingKey']>,
  ): Promise<ResponseOf<RequestChannels['pressEditingKey']>>;
  onLibraryChanged(listener: () => void): Unsubscribe;
  onScanProgressed(
    listener: (progress: PayloadOf<typeof eventChannels.scanProgressed>) => void,
  ): Unsubscribe;
  onRunningGamesChanged(
    listener: (runningGameIds: PayloadOf<typeof eventChannels.runningGamesChanged>) => void,
  ): Unsubscribe;
  onApplicationUpdateChanged(
    listener: (update: PayloadOf<typeof eventChannels.applicationUpdateChanged>) => void,
  ): Unsubscribe;
}
