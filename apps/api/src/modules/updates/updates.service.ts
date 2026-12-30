import type { UpdateStatus } from "@hamptermail/shared";
import type { Logger } from "../../config/logger.js";
import type { FindLatestVersion } from "./find-latest-version.js";
import { isNewer } from "./is-newer.js";
import type { UpdateReader, UpdatesRepository } from "./updates.repository.js";

export interface UpdateEmails {
  sendUpdate: (reader: UpdateReader, version: string) => Promise<void>;
}

export interface UpdatesService {
  status: () => UpdateStatus;
  // Looks right now. False when GitHub couldn't be reached.
  check: () => Promise<boolean>;
  // Looks, and tells the admins when there is something. The clock does this too.
  run: () => Promise<void>;
  start: () => void;
  stop: () => Promise<void>;
}

interface UpdatesDeps {
  repository: UpdatesRepository;
  emails: UpdateEmails;
  findLatest: FindLatestVersion;
  current: string;
  isAutomatic: boolean;
  canEmail: boolean;
  logger: Logger;
}

const EVERY_MS = 6 * 60 * 60_000;

export function createUpdatesService(deps: UpdatesDeps): UpdatesService {
  const { repository, emails, findLatest, current, isAutomatic, canEmail, logger } = deps;
  let newer: string | null = null;
  let checkedAt: string | null = null;
  let timer: NodeJS.Timeout | undefined;
  let running: Promise<void> = Promise.resolve();

  async function check() {
    try {
      const latest = await findLatest();
      newer = null;
      if (latest && isNewer(latest, current)) {
        newer = latest;
      }
      checkedAt = new Date().toISOString();
      return true;
    } catch (error) {
      logger.warn({ err: error }, "Could not look for a new version");
      return false;
    }
  }

  async function tell(reader: UpdateReader, version: string) {
    try {
      await emails.sendUpdate(reader, version);
      await repository.markTold(reader.id, version);
    } catch (error) {
      // Not marked, so the next round tries again.
      logger.error({ err: error }, "Could not send the email about a new version");
    }
  }

  async function tellAdmins() {
    if (!newer || !canEmail) {
      return;
    }
    const version = newer;
    const readers = await repository.adminsToTell(version);
    await Promise.all(readers.map((reader) => tell(reader, version)));
  }

  async function round() {
    try {
      await check();
      await tellAdmins();
    } catch (error) {
      logger.error({ err: error }, "Could not tell the admins about a new version");
    }
  }

  // One round at a time, and stopping waits for the last one.
  function run() {
    running = running.then(round);
    return running;
  }

  return {
    status: () => ({ current, newer, checkedAt, isAutomatic, canEmail }),
    check,
    run,
    start: () => {
      if (!isAutomatic) {
        return;
      }
      timer = setInterval(() => void run(), EVERY_MS);
      void run();
    },
    stop: async () => {
      clearInterval(timer);
      await running;
    },
  };
}
