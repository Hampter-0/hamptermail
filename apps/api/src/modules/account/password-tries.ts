const MAX_WRONG = 5;
const WINDOW_MS = 15 * 60_000;

// Stops someone at an open laptop from guessing the password.
export function createPasswordTries() {
  const wrong = new Map<string, { count: number; until: number }>();

  function current(userId: string) {
    const found = wrong.get(userId);
    if (!found || found.until < Date.now()) {
      wrong.delete(userId);
      return undefined;
    }
    return found;
  }

  return {
    areUsedUp: (userId: string) => (current(userId)?.count ?? 0) >= MAX_WRONG,
    addWrong: (userId: string) => {
      const count = (current(userId)?.count ?? 0) + 1;
      wrong.set(userId, { count, until: Date.now() + WINDOW_MS });
    },
    reset: (userId: string) => wrong.delete(userId),
  };
}
