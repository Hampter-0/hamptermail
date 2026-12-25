import { inboxPageSchema, type InboxMessage, type MessageFilter } from "@hamptermail/shared";
import { apiFetch } from "../../lib/api.js";

// How many of each mailbox are loaded, so the server knows where to go on.
function skipsOf(loaded: InboxMessage[]) {
  const counts = new Map<string, number>();
  for (const { mailboxId } of loaded) {
    counts.set(mailboxId, (counts.get(mailboxId) ?? 0) + 1);
  }
  return [...counts].map(([id, count]) => `${id}:${String(count)}`).join(",");
}

export async function listInboxes(filter: MessageFilter, loaded: InboxMessage[]) {
  const query = new URLSearchParams({ filter, skip: skipsOf(loaded) });
  const response = await apiFetch(`/api/inbox?${query.toString()}`);
  return inboxPageSchema.parse(await response.json());
}
