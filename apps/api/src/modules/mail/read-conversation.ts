import type { ConversationMessage, MessageThread } from "@hamptermail/shared";
import type { ImapFlow, SearchObject } from "imapflow";
import { listFolders } from "./folders.js";
import { inFolder } from "./in-folder.js";
import { summaryFields, toSummary } from "./message-list.js";
import { threadFields, threadOf } from "./thread-headers.js";

const MAX_MESSAGES = 50;

type Ids = Pick<MessageThread, "messageId" | "inReplyTo" | "references">;

interface Found {
  messageId: string | null;
  message: ConversationMessage;
}

// The first message everyone answers, plus the closest ones for apps that leave the rest out.
function idsToFind({ messageId, inReplyTo, references }: Ids) {
  const ids = [references[0], inReplyTo, messageId].filter((id) => typeof id === "string");
  return [...new Set(ids)];
}

const ID_HEADERS = ["message-id", "references", "in-reply-to"];

function mentions(ids: string[]): SearchObject {
  return {
    deleted: false,
    or: ids.flatMap((id) => ID_HEADERS.map((name) => ({ header: { [name]: id } }))),
  };
}

async function findIn(client: ImapFlow, folder: string, ids: string[]): Promise<Found[]> {
  const uids = await client.search(mentions(ids), { uid: true });
  if (!uids || uids.length === 0) {
    return [];
  }
  const newest = uids.slice(-MAX_MESSAGES).join(",");
  const messages = await client.fetchAll(newest, summaryFields, { uid: true });
  return messages.map((message) => ({
    messageId: threadOf(message).messageId,
    message: { ...toSummary(message), folder },
  }));
}

// What came in is in the inbox, what you answered in Sent.
async function foldersToSearch(client: ImapFlow, folder: string) {
  const folders = await listFolders(client);
  const usual = folders.filter(({ role }) => role === "inbox" || role === "sent");
  return [...new Set([folder, ...usual.map(({ path }) => path)])];
}

// Mail to yourself is in two folders. The folder you're in comes first.
function withoutDoubles(found: Found[], ownId: string | null) {
  const others = new Map<string, ConversationMessage>();
  for (const { messageId, message } of found) {
    const key = messageId ?? `${message.folder} ${String(message.uid)}`;
    if (key !== ownId && !others.has(key)) {
      others.set(key, message);
    }
  }
  return [...others.values()];
}

// The other messages of the conversation, newest first. Undefined when this one is gone.
export async function readConversation(
  client: ImapFlow,
  folder: string,
  uid: number,
): Promise<ConversationMessage[] | undefined> {
  const thread = await inFolder(client, folder, async () => {
    const message = await client.fetchOne(
      String(uid),
      { envelope: true, ...threadFields },
      { uid: true },
    );
    return message && threadOf(message);
  });
  if (!thread) {
    return undefined;
  }
  const ids = idsToFind(thread);
  if (ids.length === 0) {
    return [];
  }

  const found: Found[] = [];
  for (const path of await foldersToSearch(client, folder)) {
    found.push(...((await inFolder(client, path, () => findIn(client, path, ids))) ?? []));
  }
  return withoutDoubles(found, thread.messageId)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, MAX_MESSAGES);
}
