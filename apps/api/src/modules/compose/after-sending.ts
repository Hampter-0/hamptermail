import type { MailAddress, OriginalMessage, SentMessage } from "@hamptermail/shared";
import type { Logger } from "../../config/logger.js";
import type { MailAccount } from "../mail/imap-pool.js";
import type { MailStore } from "../mail/mail-store.js";

export interface JustSent {
  copy: Buffer;
  recipients: MailAddress[];
  rejected: string[];
  draftUid: number | null;
  original: OriginalMessage | null;
}

export type AfterSending = (account: MailAccount, sent: JustSent) => Promise<SentMessage>;

interface AfterSendingDeps {
  store: Pick<MailStore, "saveMessage" | "removeDraft" | "markReplied">;
  // Keeps the people you write to, for completing their address next time.
  remember: (mailboxId: string, people: MailAddress[]) => Promise<void>;
  logger: Logger;
}

// What there is to do once a message is out: a copy in Sent, the draft away, and so on.
export function createAfterSending({ store, remember, logger }: AfterSendingDeps): AfterSending {
  // The message is already out, so a problem here must not look like it wasn't sent.
  async function tryTo(task: string, run: () => Promise<unknown>) {
    try {
      await run();
      return true;
    } catch (error) {
      logger.warn({ err: error }, `Sent a message, but could not ${task}`);
      return false;
    }
  }

  return async (account, { copy, recipients, rejected, draftUid, original }) => {
    const savedToSent = await tryTo("save a copy", () =>
      store.saveMessage(account, "sent", copy, ["\\Seen"]),
    );
    if (draftUid) {
      await tryTo("remove the draft", () => store.removeDraft(account, draftUid));
    }
    if (original) {
      await tryTo("mark the original", () => store.markReplied(account, original));
    }
    const reached = recipients.filter(({ address }) => !rejected.includes(address));
    await tryTo("remember the addresses", () => remember(account.id, reached));
    return { rejected, savedToSent };
  };
}
