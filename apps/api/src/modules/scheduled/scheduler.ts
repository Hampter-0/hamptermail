import type { Logger } from "../../config/logger.js";
import type { ScheduledRepository } from "./scheduled.repository.js";
import type { SendScheduled } from "./send-scheduled.js";

export interface Scheduler {
  start: () => Promise<void>;
  // Sends what is due right now. The clock does this too.
  run: () => Promise<void>;
  stop: () => Promise<void>;
}

const EVERY_MS = 15_000;

export function createScheduler(
  repository: ScheduledRepository,
  sender: SendScheduled,
  logger: Logger,
): Scheduler {
  let timer: NodeJS.Timeout | undefined;
  let running: Promise<void> = Promise.resolve();

  async function sendDue() {
    try {
      const due = await repository.startDue(new Date());
      await Promise.all(due.map((row) => sender.send(row)));
    } catch (error) {
      logger.error({ err: error }, "Could not look for scheduled messages");
    }
  }

  // One round at a time, and stopping waits for the last one.
  function run() {
    running = running.then(sendDue);
    return running;
  }

  return {
    run,
    start: async () => {
      for (const row of await repository.findInterrupted()) {
        // It may be out already, and sending it twice is worse than asking.
        await sender.giveUp(row, "UNKNOWN");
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
