import type { MailEvent } from "@hamptermail/shared";
import type { MailAccounts } from "../mail/mail-accounts.js";
import { MailboxUnavailableError } from "../mail/mailbox-unavailable-error.js";
import type { MailboxesRepository } from "../mailboxes/mailboxes.repository.js";
import type { SharedWatchers } from "./shared-watchers.js";

export interface EventsService {
  // Tells about changes in every mailbox this user can read. Returns a function that stops it.
  listen: (userId: string, onEvent: (event: MailEvent) => void) => Promise<() => void>;
  close: () => void;
}

interface EventsDeps {
  mailboxes: Pick<MailboxesRepository, "listForUser">;
  accounts: MailAccounts;
  watchers: SharedWatchers;
}

export function createEventsService({ mailboxes, accounts, watchers }: EventsDeps): EventsService {
  async function findAccount(mailboxId: string, userId: string) {
    try {
      return await accounts.find({ mailboxId, userId });
    } catch (error) {
      // One broken mailbox shouldn't stop the others.
      if (error instanceof MailboxUnavailableError) {
        return undefined;
      }
      throw error;
    }
  }

  async function readableAccounts(userId: string) {
    const readable = await mailboxes.listForUser(userId);
    const found = await Promise.all(readable.map(({ id }) => findAccount(id, userId)));
    return found.filter((account) => account !== undefined);
  }

  return {
    listen: async (userId, onEvent) => {
      const stops = (await readableAccounts(userId)).map((account) =>
        watchers.listen(account, () => {
          onEvent({ mailboxId: account.id });
        }),
      );
      return () => {
        for (const stop of stops) {
          stop();
        }
      };
    },
    close: () => {
      watchers.close();
    },
  };
}
