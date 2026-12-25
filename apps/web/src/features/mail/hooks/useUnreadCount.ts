import type { MailFolder, MyMailbox } from "@hamptermail/shared";
import { useQueries, type UseQueryResult } from "@tanstack/react-query";
import { foldersQuery } from "./useFolders.js";

function countUnread(results: UseQueryResult<MailFolder[]>[]) {
  return results
    .flatMap(({ data = [] }) => data)
    .filter(({ role }) => role === "inbox")
    .reduce((total, { unread }) => total + unread, 0);
}

// In the inboxes of all these mailboxes together.
export function useUnreadCount(mailboxes: MyMailbox[]) {
  return useQueries({
    queries: mailboxes.map(({ id }) => foldersQuery(id)),
    combine: countUnread,
  });
}
