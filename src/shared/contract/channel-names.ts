export const requestChannelNames = {
  getApplicationInformation: 'application.getInformation',
  addLibraryFolder: 'library.addFolder',
  listLibraryFolders: 'library.listFolders',
  scanLibraryFolder: 'library.scanFolder',
  listGames: 'games.list',
  launchGame: 'games.launch',
} as const;

export const eventChannelNames = {
  libraryChanged: 'library.changed',
  scanProgressed: 'scan.progress',
} as const;
