// Calls made while a pass runs are answered by one more pass instead of a second pass in parallel.
export function runOnePassAtATime(pass: () => Promise<void>): () => Promise<void> {
  let runningPasses: Promise<void> | undefined;
  let isAnotherPassNeeded = false;

  async function passUntilNothingIsLeft(): Promise<void> {
    await pass();
    if (isAnotherPassNeeded) {
      isAnotherPassNeeded = false;
      await passUntilNothingIsLeft();
    }
  }

  return () => {
    if (runningPasses !== undefined) {
      isAnotherPassNeeded = true;
      return runningPasses;
    }
    runningPasses = passUntilNothingIsLeft().finally(() => {
      runningPasses = undefined;
    });
    return runningPasses;
  };
}
