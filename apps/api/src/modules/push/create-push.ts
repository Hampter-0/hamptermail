import type { Database } from "@hamptermail/db";
import type { Logger } from "../../config/logger.js";
import type { SharedWatchers } from "../events/shared-watchers.js";
import type { MailAccounts } from "../mail/mail-accounts.js";
import type { MailStore } from "../mail/mail-store.js";
import { readFirebaseConfig, type FirebaseKey } from "./firebase-config.js";
import { createMailPusher } from "./mail-pusher.js";
import { createPushSender, type SendPush } from "./push-sender.js";
import { createPushRepository } from "./push.repository.js";
import { createPushService } from "./push.service.js";

interface PushParts {
  db: Database;
  folder: string | undefined;
  accounts: MailAccounts;
  store: MailStore;
  watchers: SharedWatchers;
  logger: Logger;
  createSender?: (key: FirebaseKey) => SendPush;
}

export function createPush(parts: PushParts) {
  const { db, folder, createSender = createPushSender, ...shared } = parts;
  const repository = createPushRepository(db);
  let readConfig;
  if (folder) {
    readConfig = () => readFirebaseConfig(folder);
  }
  return createPushService({
    repository,
    readConfig,
    createSender,
    createPusher: (sendPush) => createMailPusher({ ...shared, repository, sendPush }),
    logger: shared.logger,
  });
}
