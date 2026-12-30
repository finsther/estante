import type {Clock} from '../ports/clock';
import type {CoverProviderAccess} from '../ports/cover-provider-access';
import type {SearchedGame} from '../ports/game-cover-provider';
import type {GameCoverRepository, GameCoverSearch} from '../ports/game-cover-repository';
import type {GameRepository} from '../ports/game-repository';
import {lookUpEachGame} from './look-up-each-game';
import {runOnePassAtATime} from './run-one-pass-at-a-time';

export interface SyncGameCoversDependencies {
  readonly games: Pick<GameRepository, 'list'>;
  readonly covers: GameCoverRepository;
  // Read on every pass, so credentials saved in Ajustes are used from the next one.
  readonly coverProvider: Pick<CoverProviderAccess, 'current'>;
  readonly clock: Clock;
}

export type SyncGameCovers = () => Promise<void>;

// The provider keeps adding covers, so a missing one is looked up again after a week.
const NOT_FOUND_RETRY_INTERVAL_IN_MILLISECONDS = 7 * 24 * 60 * 60 * 1000;

export function createSyncGameCovers(dependencies: SyncGameCoversDependencies): SyncGameCovers {
  return runOnePassAtATime(() => syncAwaitingCovers(dependencies));
}

function isSearchDue(
  {name, releaseYear}: SearchedGame,
  search: GameCoverSearch | undefined,
  now: Date,
): boolean {
  if (search?.searchedGame.name !== name || search.searchedGame.releaseYear !== releaseYear) {
    return true;
  }
  return (
    search.cover === undefined &&
    now.getTime() - search.searchedAt.getTime() >= NOT_FOUND_RETRY_INTERVAL_IN_MILLISECONDS
  );
}

// A game whose search fails stays awaiting for the next pass.
async function syncAwaitingCovers({
  games,
  covers,
  coverProvider,
  clock,
}: SyncGameCoversDependencies): Promise<void> {
  const provider = coverProvider.current();
  if (provider === undefined) {
    return;
  }
  // The user may call a game anything, so only its original information says which game it is.
  await lookUpEachGame(games.list(), async ({id, originalInformation}) => {
    const searchedGame: SearchedGame = {
      name: originalInformation.name,
      releaseYear: originalInformation.releaseYear,
    };
    if (isSearchDue(searchedGame, covers.findSearch(id), clock())) {
      const cover = await provider.findCover(searchedGame);
      covers.saveSearch(id, {searchedGame, searchedAt: clock(), cover});
    }
  });
}
