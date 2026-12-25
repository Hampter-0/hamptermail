import type { ConversationMessage, SearchMessagesQuery, SearchPage } from "@hamptermail/shared";
import type { ImapFlow } from "imapflow";
import { inFolder } from "./in-folder.js";
import { searchFor, summaryFields, toIsoDate, toSummary } from "./message-list.js";
import { newestFirst } from "./newest-first.js";

const PAGE_SIZE = 50;

interface Hit {
  folder: string;
  uid: number;
  date: string;
}

// Only the newest ones, because the page can't need more than that from one folder.
async function findIn(client: ImapFlow, folder: string, query: SearchMessagesQuery, max: number) {
  const found = await client.search(searchFor(query), { uid: true });
  if (!found) {
    throw new Error("The mail server refused the search");
  }
  if (found.length === 0) {
    return { total: 0, hits: [] };
  }
  const newest = (await newestFirst(client, found)).slice(0, max);
  const messages = await client.fetchAll(
    newest.join(","),
    { uid: true, internalDate: true },
    { uid: true },
  );
  const hits = messages.map(({ uid, internalDate }): Hit => {
    return { folder, uid, date: toIsoDate(internalDate) };
  });
  return { total: found.length, hits };
}

async function readHits(client: ImapFlow, folder: string, uids: number[]) {
  const messages = await client.fetchAll(uids.join(","), summaryFields, { uid: true });
  return messages.map((message): ConversationMessage => ({ ...toSummary(message), folder }));
}

function newestOnTop(a: { date: string }, b: { date: string }) {
  return b.date.localeCompare(a.date);
}

export async function searchEverywhere(
  client: ImapFlow,
  folders: string[],
  query: SearchMessagesQuery,
): Promise<SearchPage> {
  const end = query.skip + PAGE_SIZE;
  const hits: Hit[] = [];
  let total = 0;
  for (const folder of folders) {
    const found = await inFolder(client, folder, () => findIn(client, folder, query, end));
    hits.push(...(found?.hits ?? []));
    total += found?.total ?? 0;
  }

  const page = hits.sort(newestOnTop).slice(query.skip, end);
  const messages: ConversationMessage[] = [];
  for (const folder of new Set(page.map((hit) => hit.folder))) {
    const uids = page.filter((hit) => hit.folder === folder).map(({ uid }) => uid);
    messages.push(
      ...((await inFolder(client, folder, () => readHits(client, folder, uids))) ?? []),
    );
  }
  return { messages: messages.sort(newestOnTop), total, hasMore: total > end };
}
