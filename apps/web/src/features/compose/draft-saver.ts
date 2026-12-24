import type { OutgoingMessage } from "@hamptermail/shared";

export type DraftStatus = "idle" | "saving" | "saved" | "failed";

interface DraftSaverOptions {
  draftUid: number | null;
  // Returns the number of the new version.
  save: (message: OutgoingMessage) => Promise<number | null>;
  onStatus: (status: DraftStatus) => void;
}

const WAIT_MS = 3000;

// Saves a while after you stop typing. One at a time, because every version replaces the last.
export function createDraftSaver({ draftUid, save, onStatus }: DraftSaverOptions) {
  let uid = draftUid;
  let waiting: OutgoingMessage | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let queue = Promise.resolve();

  async function saveWaiting() {
    const message = waiting;
    if (!message) {
      return;
    }
    waiting = undefined;
    onStatus("saving");
    try {
      uid = await save({ ...message, draftUid: uid });
      onStatus("saved");
    } catch {
      // Unless you typed something newer in the meantime.
      waiting ??= message;
      onStatus("failed");
    }
  }

  function flush() {
    clearTimeout(timer);
    queue = queue.then(saveWaiting);
    return queue;
  }

  return {
    changed: (message: OutgoingMessage) => {
      waiting = message;
      clearTimeout(timer);
      timer = setTimeout(() => void flush(), WAIT_MS);
    },
    flush,
    // Forgets what wasn't saved yet, and waits for what is being saved.
    stop: async () => {
      waiting = undefined;
      clearTimeout(timer);
      await queue;
      waiting = undefined;
      return uid;
    },
    hasUnsaved: () => waiting !== undefined,
  };
}

export type DraftSaver = ReturnType<typeof createDraftSaver>;
