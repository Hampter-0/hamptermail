import type { ListMessagesQuery, MessagePage, MessageSummary } from "@hamptermail/shared";
import type { FetchMessageObject, ImapFlow, MessageAddressObject, SearchObject } from "imapflow";
import { groupConversations } from "./group-conversations.js";
import { messageParts } from "./message-parts.js";
import { newestFirst } from "./newest-first.js";

const PAGE_SIZE = 50;

export const summaryFields = {
  uid: true,
  flags: true,
  envelope: true,
  bodyStructure: true,
  internalDate: true,
};

export function toAddresses(addresses: MessageAddressObject[] = []) {
  return addresses.map(({ name = "", address = "" }) => ({ name, address }));
}

export function toIsoDate(date: Date | string | undefined) {
  const parsed = new Date(date ?? 0);
  if (Number.isNaN(parsed.getTime())) {
    return new Date(0).toISOString();
  }
  return parsed.toISOString();
}

function hasAttachments({ bodyStructure }: FetchMessageObject) {
  if (!bodyStructure) {
    return false;
  }
  // Logos in a signature have a content id, and would put a paperclip on every message.
  return messageParts(bodyStructure).attachments.some(({ contentId }) => !contentId);
}

export function toSummary(message: FetchMessageObject): MessageSummary {
  const { uid, envelope, flags = new Set<string>() } = message;
  return {
    uid,
    subject: envelope?.subject ?? "",
    from: toAddresses(envelope?.from),
    to: toAddresses(envelope?.to),
    // When it arrived. The date in the message itself is up to the sender.
    date: toIsoDate(message.internalDate),
    seen: flags.has("\\Seen"),
    flagged: flags.has("\\Flagged"),
    answered: flags.has("\\Answered"),
    hasAttachments: hasAttachments(message),
  };
}

export function searchFor({ filter, search }: Pick<ListMessagesQuery, "filter" | "search">) {
  const criteria: SearchObject = { deleted: false };
  if (filter === "unread") {
    criteria.seen = false;
  }
  if (filter === "flagged") {
    criteria.flagged = true;
  }
  if (search) {
    criteria.text = search;
  }
  return criteria;
}

async function conversationsOf(client: ImapFlow, found: number[], group: boolean) {
  const uids = await newestFirst(client, found);
  if (group) {
    return groupConversations(client, uids);
  }
  return uids.map((uid) => ({ id: uid, uids: [uid] }));
}

// Works on the folder that is open.
export async function listMessages(
  client: ImapFlow,
  query: ListMessagesQuery,
): Promise<MessagePage> {
  const found = await client.search(searchFor(query), { uid: true });
  if (!found) {
    throw new Error("The mail server refused the search");
  }
  const conversations = await conversationsOf(client, found, query.group);
  const total = conversations.length;
  const end = query.skip + PAGE_SIZE;
  const page = conversations.slice(query.skip, end);
  if (page.length === 0) {
    return { messages: [], total, hasMore: false };
  }

  const uids = page.flatMap((conversation) => conversation.uids);
  const fetched = await client.fetchAll(uids.join(","), summaryFields, { uid: true });
  const summaries = new Map(fetched.map((message) => [message.uid, toSummary(message)]));
  const messages = page.flatMap(({ id, uids }) =>
    uids.flatMap((uid) => {
      const summary = summaries.get(uid);
      // Someone can delete it in the meantime.
      if (!summary) {
        return [];
      }
      return { ...summary, conversation: id };
    }),
  );
  return { messages, total, hasMore: total > end };
}
