import type { PushApp, PushDeviceInput } from "@hamptermail/shared";
import type { Logger } from "../../config/logger.js";
import type { FirebaseConfig, FirebaseKey } from "./firebase-config.js";
import type { MailPusher } from "./mail-pusher.js";
import type { SendPush } from "./push-sender.js";
import type { PushRepository } from "./push.repository.js";

export interface PushService {
  // Null when this server has no Firebase project.
  app: () => PushApp | null;
  addDevice: (userId: string, device: PushDeviceInput) => Promise<void>;
  start: () => Promise<void>;
  stop: () => void;
}

interface PushDeps {
  repository: PushRepository;
  // Undefined when nobody set it up.
  readConfig: (() => Promise<FirebaseConfig>) | undefined;
  createSender: (key: FirebaseKey) => SendPush;
  createPusher: (sendPush: SendPush) => MailPusher;
  logger: Logger;
}

// Notices new access, removed mailboxes and changed passwords.
const SYNC_MS = 60_000;

export function createPushService(deps: PushDeps): PushService {
  const { repository, readConfig, createSender, createPusher, logger } = deps;
  let app: PushApp | null = null;
  let pusher: MailPusher | undefined;
  let timer: NodeJS.Timeout | undefined;

  let syncing: Promise<void> = Promise.resolve();

  async function update() {
    try {
      await pusher?.sync();
    } catch (error) {
      logger.warn({ err: error }, "Could not update the mailboxes for push messages");
    }
  }

  // One at a time, or two of them would start watching the same mailbox.
  function sync() {
    syncing = syncing.then(update);
    return syncing;
  }

  return {
    app: () => app,
    addDevice: async (userId, device) => {
      await repository.save(userId, device);
      void sync();
    },
    start: async () => {
      if (!readConfig) {
        return;
      }
      try {
        const config = await readConfig();
        app = config.app;
        pusher = createPusher(createSender(config.key));
        logger.info({ project: config.app.projectId }, "Push messages are on");
      } catch (error) {
        // Mail itself works fine without it.
        logger.error({ err: error }, "Push messages are off, because of the Firebase files");
        return;
      }
      timer = setInterval(() => void sync(), SYNC_MS);
      void sync();
    },
    stop: () => {
      clearInterval(timer);
      pusher?.stop();
      pusher = undefined;
    },
  };
}
