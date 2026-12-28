export interface SearchedGame {
  readonly name: string;
  // Tells apart the games that share a name, such as Prey from 2006 and from 2017.
  readonly releaseYear: number | null;
}

export interface ProviderCover {
  readonly providerGameId: string;
  readonly imageUrl: string;
}

export interface GameCoverProvider {
  // Resolves to undefined when the provider has no cover for this game; rejects when it cannot be reached.
  findCover(game: SearchedGame): Promise<ProviderCover | undefined>;
}
