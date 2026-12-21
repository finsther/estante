export const requestChannelNames = {
  getApplicationInformation: 'application.getInformation',
  addLibraryFolder: 'library.addFolder',
  listLibraryFolders: 'library.listFolders',
  scanLibraryFolder: 'library.scanFolder',
  removeLibraryFolder: 'library.removeFolder',
  listGames: 'games.list',
  launchGame: 'games.launch',
  addGameExecutable: 'games.addExecutable',
  changeGameExecutable: 'games.changeExecutable',
  showGameInFolder: 'games.showInFolder',
  removeGame: 'games.remove',
  restoreGame: 'games.restore',
  openGameSourcePage: 'games.openSourcePage',
  searchProviderGames: 'metadata.searchGames',
  chooseProviderGame: 'games.chooseProviderGame',
  getMetadataProviderSettings: 'settings.getMetadataProvider',
  saveMetadataProviderApiKey: 'settings.saveMetadataProviderKey',
  removeMetadataProviderApiKey: 'settings.removeMetadataProviderKey',
  openMetadataProviderApiKeyPage: 'settings.openMetadataProviderKeyPage',
  listRunningGames: 'games.listRunning',
} as const;

export const eventChannelNames = {
  libraryChanged: 'library.changed',
  scanProgressed: 'scan.progress',
  runningGamesChanged: 'games.runningChanged',
} as const;
