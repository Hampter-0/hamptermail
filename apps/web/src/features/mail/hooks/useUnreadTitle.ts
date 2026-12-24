import type { MailFolder, MyMailbox } from "@hamptermail/shared";
import { useQueries, type UseQueryResult } from "@tanstack/react-query";
import { useEffect } from "react";
import { setTitleCount } from "../../../lib/title-count.js";
import { foldersQuery } from "./useFolders.js";

function countUnread(results: UseQueryResult<MailFolder[]>[]) {
  return results
    .flatMap(({ data = [] }) => data)
    .filter(({ role }) => role === "inbox")
    .reduce((total, { unread }) => total + unread, 0);
}

// Counts the inboxes of all your mailboxes in the title of the tab.
export function useUnreadTitle(mailboxes: MyMailbox[]) {
  const unread = useQueries({
    queries: mailboxes.map(({ id }) => foldersQuery(id)),
    combine: countUnread,
  });
  useEffect(() => {
    setTitleCount(unread);
    return () => {
      setTitleCount(0);
    };
  }, [unread]);
}
