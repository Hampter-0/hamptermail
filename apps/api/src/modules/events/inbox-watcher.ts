import type { MailAccount } from "../mail/imap-pool.js";
import { MailboxUnavailableError } from "../mail/mailbox-unavailable-error.js";
import type { OpenInbox, OpenInboxFn } from "./open-inbox.js";

// A batch of new mail comes in as many small changes.
const GATHER_MS = 300;
const FIRST_RETRY_MS = 5_000;
const LAST_RETRY_MS = 5 * 60_000;

export interface InboxWatcher {
  stop: () => void;
}

// Keeps listening to one inbox until you stop it, also when the mail server restarts.
export function watchInbox(
  account: MailAccount,
  open: OpenInboxFn,
  onChange: () => void,
): InboxWatcher {
  let inbox: OpenInbox | undefined;
  let gathering: NodeJS.Timeout | undefined;
  let retrying: NodeJS.Timeout | undefined;
  let retryDelay = FIRST_RETRY_MS;
  let stopped = false;

  function changed() {
    if (stopped) {
      return;
    }
    gathering ??= setTimeout(() => {
      gathering = undefined;
      onChange();
    }, GATHER_MS).unref();
  }

  function retryLater() {
    if (stopped) {
      return;
    }
    clearTimeout(retrying);
    retrying = setTimeout(() => {
      void start(true);
    }, retryDelay).unref();
    retryDelay = Math.min(retryDelay * 2, LAST_RETRY_MS);
  }

  function lost() {
    inbox = undefined;
    retryLater();
  }

  async function start(isRetry: boolean) {
    try {
      const opened = await open(account, { onChange: changed, onLost: lost });
      if (stopped) {
        opened.close();
        return;
      }
      inbox = opened;
      retryDelay = FIRST_RETRY_MS;
    } catch (error) {
      // Trying a wrong password again and again gets us blocked by fail2ban.
      if (error instanceof MailboxUnavailableError && error.reason === "WRONG_PASSWORD") {
        return;
      }
      retryLater();
      return;
    }
    if (isRetry) {
      // Mail can have come in while nobody was listening.
      changed();
    }
  }

  void start(false);
  return {
    stop: () => {
      stopped = true;
      clearTimeout(gathering);
      clearTimeout(retrying);
      inbox?.close();
    },
  };
}
