import type { Database } from "@hamptermail/db";
import type { MailAddress } from "@hamptermail/shared";
import type { Logger } from "../../config/logger.js";
import { createAfterSending } from "../compose/after-sending.js";
import { createComposeService } from "../compose/compose.service.js";
import type { SendRaw } from "../compose/smtp-sender.js";
import { createUploadStore } from "../compose/upload-store.js";
import type { MailAccounts } from "../mail/mail-accounts.js";
import type { MailStore } from "../mail/mail-store.js";
import { createScheduledRepository } from "./scheduled.repository.js";
import { createScheduledService } from "./scheduled.service.js";
import { createScheduler } from "./scheduler.js";
import { createSendScheduled } from "./send-scheduled.js";

interface SendingDeps {
  db: Database;
  accounts: MailAccounts;
  store: MailStore;
  sendRaw: SendRaw;
  remember: (mailboxId: string, people: MailAddress[]) => Promise<void>;
  logger: Logger;
}

// Sending now and sending later know about each other's drafts.
export function createSending({ db, accounts, store, sendRaw, remember, logger }: SendingDeps) {
  const afterSending = createAfterSending({ store, remember, logger });
  const repository = createScheduledRepository(db);
  const deps = { repository, accounts, store, sendRaw, afterSending, logger };

  return {
    compose: createComposeService({
      accounts,
      store,
      sendRaw,
      uploads: createUploadStore(),
      afterSending,
      onDraftGone: (mailboxId, uid) => repository.remove(mailboxId, uid),
    }),
    scheduled: createScheduledService({ repository, accounts, store }),
    scheduler: createScheduler(repository, createSendScheduled(deps), logger),
  };
}
