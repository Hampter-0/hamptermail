import type { ListMessagesQuery, MessagePage, MessageSummary } from "@hamptermail/shared";
import type { FetchMessageObject, ImapFlow, MessageAddressObject, SearchObject } from "imapflow";
import { messageParts } from "./message-parts.js";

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

function toIsoDate(date: Date | string | undefined) {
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

function searchFor({ filter, search }: ListMessagesQuery) {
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

// Works on the folder that is open.
export async function listMessages(
  client: ImapFlow,
  query: ListMessagesQuery,
): Promise<MessagePage> {
  const { before = Infinity } = query;
  const found = await client.search(searchFor(query), { uid: true });
  if (!found) {
    throw new Error("The mail server refused the search");
  }
  const older = found.filter((uid) => uid < before).sort((a, b) => b - a);
  const page = older.slice(0, PAGE_SIZE);
  if (page.length === 0) {
    return { messages: [], total: found.length, nextBefore: null };
  }

  const messages = await client.fetchAll(page.join(","), summaryFields, { uid: true });
  let nextBefore = null;
  if (older.length > page.length) {
    nextBefore = page.at(-1) ?? null;
  }
  return {
    messages: messages.map(toSummary).sort((a, b) => b.uid - a.uid),
    total: found.length,
    nextBefore,
  };
}
