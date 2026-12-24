import type { MailAccount } from "../mail/imap-pool.js";
import { watchInbox, type InboxWatcher } from "./inbox-watcher.js";
import type { OpenInboxFn } from "./open-inbox.js";

export interface SharedWatchers {
  // Returns a function that stops listening.
  listen: (account: MailAccount, listener: () => void) => () => void;
  close: () => void;
}

interface Entry {
  settings: string;
  listeners: Set<() => void>;
  watcher: InboxWatcher;
  closing?: NodeJS.Timeout;
}

// Switching tabs for a moment shouldn't mean signing in again. It also remembers a wrong password.
const KEEP_OPEN_MS = 5 * 60_000;

// One connection per mailbox, however many people have it open.
export function createSharedWatchers(open: OpenInboxFn): SharedWatchers {
  const entries = new Map<string, Entry>();
  let isClosed = false;

  function add(account: MailAccount, settings: string, listeners: Set<() => void>) {
    const watcher = watchInbox(account, open, () => {
      for (const listener of listeners) {
        listener();
      }
    });
    const entry: Entry = { settings, listeners, watcher };
    entries.set(account.id, entry);
    return entry;
  }

  function entryFor(account: MailAccount) {
    const settings = JSON.stringify([account.server, account.credentials]);
    const current = entries.get(account.id);
    if (current?.settings === settings) {
      return current;
    }
    // The password or server changed, so everyone moves to a new connection.
    clearTimeout(current?.closing);
    current?.watcher.stop();
    return add(account, settings, current?.listeners ?? new Set());
  }

  function closeLater(id: string) {
    const entry = entries.get(id);
    if (!entry || entry.listeners.size > 0) {
      return;
    }
    clearTimeout(entry.closing);
    entry.closing = setTimeout(() => {
      entry.watcher.stop();
      entries.delete(id);
    }, KEEP_OPEN_MS).unref();
  }

  return {
    listen: (account, listener) => {
      if (isClosed) {
        return () => undefined;
      }
      const { listeners, closing } = entryFor(account);
      clearTimeout(closing);
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
        closeLater(account.id);
      };
    },
    close: () => {
      isClosed = true;
      for (const { watcher, closing } of entries.values()) {
        clearTimeout(closing);
        watcher.stop();
      }
      entries.clear();
    },
  };
}
