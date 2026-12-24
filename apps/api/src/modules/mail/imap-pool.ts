import { ImapFlow, type ImapFlowOptions } from "imapflow";
import {
  mailLoginFailure,
  type MailCredentials,
  type MailServer,
} from "../mailboxes/check-mail-login.js";
import { imapOptions } from "../mailboxes/imap-options.js";
import { MailboxUnavailableError } from "./mailbox-unavailable-error.js";

export interface MailAccount {
  id: string;
  displayName: string;
  server: MailServer;
  credentials: MailCredentials;
}

type Task<T> = (client: ImapFlow) => Promise<T>;

export interface ImapPool {
  // Runs the task on the shared connection of this mailbox.
  use: <T>(account: MailAccount, task: Task<T>) => Promise<T>;
  // A separate connection, for things that would keep the shared one busy. Close it yourself.
  open: (account: MailAccount) => Promise<ImapFlow>;
  close: () => void;
}

interface Entry {
  settings: string;
  client: Promise<ImapFlow>;
  timer: NodeJS.Timeout;
}

const KEEP_OPEN_MS = 5 * 60_000;
const DROPPED_CODES = new Set(["NoConnection", "EConnectionClosed", "ETIMEOUT", "ECONNRESET"]);

function wasDropped(error: unknown) {
  return error instanceof Error && "code" in error && DROPPED_CODES.has(String(error.code));
}

export async function connectImap(
  { server, credentials }: MailAccount,
  options: Partial<ImapFlowOptions> = {},
) {
  const client = new ImapFlow({ ...imapOptions(server, credentials), ...options });
  // Without a listener a dropped connection would take the whole server down.
  client.on("error", () => undefined);
  try {
    await client.connect();
    return client;
  } catch (error) {
    client.close();
    throw new MailboxUnavailableError(mailLoginFailure(error));
  }
}

async function closeWhenConnected(client: Promise<ImapFlow>) {
  try {
    (await client).close();
  } catch {
    // It never connected, so there is nothing to close.
  }
}

export function createImapPool(): ImapPool {
  const entries = new Map<string, Entry>();

  function drop(id: string, entry: Entry) {
    clearTimeout(entry.timer);
    if (entries.get(id) === entry) {
      entries.delete(id);
    }
    void closeWhenConnected(entry.client);
  }

  function add(account: MailAccount, settings: string) {
    const timer = setTimeout(() => {
      drop(account.id, entry);
    }, KEEP_OPEN_MS).unref();
    const entry: Entry = { settings, client: connectImap(account), timer };
    entries.set(account.id, entry);
    return entry;
  }

  function entryFor(account: MailAccount) {
    const settings = JSON.stringify([account.server, account.credentials]);
    const current = entries.get(account.id);
    if (current?.settings === settings) {
      return current;
    }
    if (current) {
      drop(account.id, current);
    }
    return add(account, settings);
  }

  async function clientOf(account: MailAccount, entry: Entry) {
    try {
      const client = await entry.client;
      entry.timer.refresh();
      return client;
    } catch (error) {
      // A wrong password stays remembered for a while: fail2ban blocks us if we keep trying.
      if (!(error instanceof MailboxUnavailableError && error.reason === "WRONG_PASSWORD")) {
        drop(account.id, entry);
      }
      throw error;
    }
  }

  async function use<T>(account: MailAccount, task: Task<T>, isRetry = false): Promise<T> {
    const entry = entryFor(account);
    const client = await clientOf(account, entry);
    try {
      return await task(client);
    } catch (error) {
      if (!wasDropped(error) && client.usable) {
        throw error;
      }
      drop(account.id, entry);
      if (isRetry) {
        throw new MailboxUnavailableError("UNREACHABLE");
      }
      // The server hung up on a connection we kept open, so try once with a new one.
      return use(account, task, true);
    }
  }

  return {
    use: (account, task) => use(account, task),
    open: (account) => connectImap(account),
    close: () => {
      for (const [id, entry] of entries) {
        drop(id, entry);
      }
    },
  };
}
