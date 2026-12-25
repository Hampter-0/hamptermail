import type { QueryClient } from "@tanstack/react-query";
import { mailKeys } from "./hooks/mail-keys.js";

export async function refreshMailbox(client: QueryClient, mailboxId: string) {
  await Promise.all([
    client.invalidateQueries({ queryKey: mailKeys.mailboxLists(mailboxId) }),
    client.invalidateQueries({ queryKey: mailKeys.inboxes }),
    client.invalidateQueries({ queryKey: mailKeys.scheduled(mailboxId) }),
    client.invalidateQueries({ queryKey: mailKeys.folders(mailboxId) }),
    client.invalidateQueries({ queryKey: mailKeys.conversations(mailboxId) }),
  ]);
}
