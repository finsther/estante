export interface InstalledStoreGame {
  // What the store itself uses to open the game.
  readonly storeGameId: string;
  readonly name: string;
  readonly gameFolderPath: string;
}

export interface StoreLibraryListing {
  readonly installedGames: readonly InstalledStoreGame[];
  // The store knows these, but whether they are installed cannot be told now: their drive is not connected,
  // what the store wrote about them cannot be read or it is still downloading them.
  readonly undecidedGameIds: readonly string[];
}

export interface StoreLibrary {
  // Undefined when the store is not installed or its library cannot be read.
  list(): Promise<StoreLibraryListing | undefined>;
}
