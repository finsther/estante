// A single game may fail on its own, but this many in a row mean the provider cannot be reached.
const FAILURES_IN_A_ROW_THAT_STOP = 3;

// One game the provider answers wrongly does not keep the ones after it waiting. Rejects as the last failed one did.
export async function lookUpEachGame<Game>(
  games: Iterable<Game>,
  lookUp: (game: Game) => Promise<void>,
): Promise<void> {
  let failuresInARow = 0;
  let lastFailedLookup: Promise<void> | undefined;
  for (const game of games) {
    const lookup = lookUp(game);
    try {
      await lookup;
      failuresInARow = 0;
    } catch {
      lastFailedLookup = lookup;
      failuresInARow += 1;
      if (failuresInARow === FAILURES_IN_A_ROW_THAT_STOP) {
        break;
      }
    }
  }
  await lastFailedLookup;
}
