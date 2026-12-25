import type { Logger } from "../../config/logger.js";
import type { SharedWatchers } from "../events/shared-watchers.js";
import type { MailAccount } from "../mail/imap-pool.js";
import type { MailAccounts } from "../mail/mail-accounts.js";
import type { MailStore } from "../mail/mail-store.js";
import { hasNewMail, lastMailOf, type LastMail } from "./new-mail.js";
import type { SendPush } from "./push-sender.js";
import type { PushDevice, PushRepository } from "./push.repository.js";

interface MailPusherDeps {
  repository: PushRepository;
  accounts: MailAccounts;
  store: Pick<MailStore, "listMessages">;
  watchers: SharedWatchers;
  sendPush: SendPush;
  logger: Logger;
}

interface Watch {
  settings: string;
  stop: () => void;
}

const INBOX = { folder: "INBOX", search: "", filter: "all", skip: 0, group: false } as const;

// Watches the mailboxes that a phone wants to hear about, also when nobody has them open.
export function createMailPusher(deps: MailPusherDeps) {
  const { repository, accounts, store, watchers, sendPush, logger } = deps;
  const watches = new Map<string, Watch>();
  const lastMail = new Map<string, LastMail>();
  const checks = new Map<string, Promise<void>>();

  async function push({ token }: PushDevice, mailboxId: string) {
    try {
      if ((await sendPush(token, mailboxId)) === "gone") {
        await repository.remove(token);
      }
    } catch (error) {
      logger.warn({ err: error }, "Could not send a push message");
    }
  }

  async function lookAt(account: MailAccount) {
    const page = await store.listMessages(account, INBOX);
    const messages = page?.messages ?? [];
    const last = lastMail.get(account.id);
    lastMail.set(account.id, lastMailOf(messages, last));
    // The first time everything is new to us.
    if (!last || !hasNewMail(messages, last)) {
      return;
    }
    // Asked again each time, because access can be taken away.
    const devices = (await repository.devicesByMailbox()).get(account.id) ?? [];
    await Promise.all(devices.map((device) => push(device, account.id)));
  }

  // One after the other, or two changes in a row would tell about the same mail twice.
  function check(account: MailAccount) {
    const previous = checks.get(account.id) ?? Promise.resolve();
    const next = previous
      .then(() => lookAt(account))
      .catch((error: unknown) => {
        logger.info({ err: error }, "Could not look for new mail");
      });
    checks.set(account.id, next);
    return next;
  }

  async function findAccount(mailboxId: string, devices: PushDevice[]) {
    try {
      return await accounts.find({ mailboxId, userId: devices[0]?.userId ?? "" });
    } catch {
      // One broken mailbox shouldn't stop the others.
      return undefined;
    }
  }

  function unwatch(mailboxId: string) {
    watches.get(mailboxId)?.stop();
    watches.delete(mailboxId);
    lastMail.delete(mailboxId);
  }

  async function watch(account: MailAccount) {
    const settings = JSON.stringify([account.server, account.credentials]);
    if (watches.get(account.id)?.settings === settings) {
      return;
    }
    watches.get(account.id)?.stop();
    const stop = watchers.listen(account, () => void check(account));
    watches.set(account.id, { settings, stop });
    await check(account);
  }

  return {
    // Starts and stops watching, after phones, access or passwords changed.
    sync: async () => {
      const wanted = await repository.devicesByMailbox();
      for (const mailboxId of watches.keys()) {
        if (!wanted.has(mailboxId)) {
          unwatch(mailboxId);
        }
      }
      for (const [mailboxId, devices] of wanted) {
        const account = await findAccount(mailboxId, devices);
        if (account) {
          await watch(account);
        }
      }
    },
    stop: () => {
      for (const mailboxId of [...watches.keys()]) {
        unwatch(mailboxId);
      }
    },
  };
}

export type MailPusher = ReturnType<typeof createMailPusher>;
