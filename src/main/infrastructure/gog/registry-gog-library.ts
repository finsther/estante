import type {
  InstalledStoreGame,
  StoreLibrary,
  StoreLibraryListing,
} from '../../ports/store-library';
import {readInstalledFolderState} from '../system/installed-folder-state';
import type {GogRegistry} from './gog-registry';

export class RegistryGogLibrary implements StoreLibrary {
  constructor(private readonly gogRegistry: GogRegistry | undefined) {}

  async list(): Promise<StoreLibraryListing | undefined> {
    if (this.gogRegistry === undefined) {
      return undefined;
    }
    const installedGames: InstalledStoreGame[] = [];
    const undecidedGameIds: string[] = [];
    for (const {gameId, name, gameFolderPath} of this.gogRegistry.listGames()) {
      const folderState = await readInstalledFolderState(gameFolderPath);
      if (folderState === 'present') {
        installedGames.push({storeGameId: gameId, name, gameFolderPath});
      } else if (folderState === 'driveNotConnected') {
        undecidedGameIds.push(gameId);
      }
    }
    return {installedGames, undecidedGameIds};
  }
}
