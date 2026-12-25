import type { InboxMessage, InboxPage, InboxQuery } from "@hamptermail/shared";
import type { MailAccounts } from "../mail/mail-accounts.js";
import type { MailStore } from "../mail/mail-store.js";
import { MailboxUnavailableError } from "../mail/mailbox-unavailable-error.js";
import type { MailboxesRepository } from "../mailboxes/mailboxes.repository.js";

export interface InboxService {
  // The inboxes of every mailbox this user can read, as one list.
  list: (userId: string, query: InboxQuery) => Promise<InboxPage>;
}

interface InboxDeps {
  mailboxes: Pick<MailboxesRepository, "listForUser">;
  accounts: MailAccounts;
  store: Pick<MailStore, "listMessages">;
}

interface Part {
  messages: InboxMessage[];
  hasMore: boolean;
  failed: InboxPage["failed"];
}

const PAGE_SIZE = 50;
const NOTHING: Part = { messages: [], hasMore: false, failed: [] };

function readSkips(skip: string) {
  const pairs = skip.split(",").map((pair) => pair.split(":"));
  return new Map(pairs.map(([id = "", count = "0"]) => [id, Number(count)]));
}

export function createInboxService({ mailboxes, accounts, store }: InboxDeps): InboxService {
  async function readOne(
    userId: string,
    mailboxId: string,
    skip: number,
    { filter }: InboxQuery,
  ): Promise<Part> {
    try {
      const account = await accounts.find({ mailboxId, userId });
      const query = { folder: "INBOX", search: "", filter, skip, group: false };
      const page = account && (await store.listMessages(account, query));
      if (!page) {
        return NOTHING;
      }
      const messages = page.messages.map(({ conversation: _conversation, ...message }) => {
        return { ...message, mailboxId };
      });
      return { messages, hasMore: page.hasMore, failed: [] };
    } catch (error) {
      // One broken mailbox shouldn't hide the others.
      if (error instanceof MailboxUnavailableError) {
        return { ...NOTHING, failed: [{ mailboxId, reason: error.reason }] };
      }
      throw error;
    }
  }

  return {
    list: async (userId, query) => {
      const skips = readSkips(query.skip);
      const readable = await mailboxes.listForUser(userId);
      const parts = await Promise.all(
        readable.map(({ id }) => readOne(userId, id, skips.get(id) ?? 0, query)),
      );
      // Every part starts where you left off, so the newest of them together come next.
      const messages = parts
        .flatMap((part) => part.messages)
        .sort((a, b) => b.date.localeCompare(a.date));
      return {
        messages: messages.slice(0, PAGE_SIZE),
        hasMore: messages.length > PAGE_SIZE || parts.some(({ hasMore }) => hasMore),
        failed: parts.flatMap(({ failed }) => failed),
      };
    },
  };
}
