export interface InstalledSteamGame {
  readonly appId: string;
  readonly name: string;
  readonly gameFolderPath: string;
}

export interface SteamLibraryListing {
  readonly installedGames: readonly InstalledSteamGame[];
  // Steam knows these, but whether they are installed cannot be told now: their drive is not connected,
  // their manifest cannot be read or Steam is still downloading them.
  readonly undecidedAppIds: readonly string[];
}

export interface SteamLibrary {
  // Undefined when Steam is not installed or its library list cannot be read.
  list(): Promise<SteamLibraryListing | undefined>;
}
