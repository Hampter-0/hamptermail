const LOCK_NAME = "hamptermail-listening-tab";

// Picks one tab of this browser. When it closes, the next one takes over. Returns a function that
// gives it up.
export function becomeLeader(onElected: () => void) {
  // Browsers only have this on https and localhost.
  if (!("locks" in navigator)) {
    return () => undefined;
  }
  const waiting = new AbortController();
  let release: () => void = () => undefined;
  const untilReleased = new Promise<void>((resolve) => {
    release = resolve;
  });
  navigator.locks
    .request(LOCK_NAME, { signal: waiting.signal }, () => {
      onElected();
      return untilReleased;
    })
    .catch(() => {
      // Gave up while waiting.
    });
  return () => {
    waiting.abort();
    release();
  };
}
