import type { MyMailbox } from "@hamptermail/shared";
import { useEffect } from "react";
import { setTitleCount } from "../../../lib/title-count.js";
import { useUnreadCount } from "./useUnreadCount.js";

// Counts the inboxes of all your mailboxes in the title of the tab.
export function useUnreadTitle(mailboxes: MyMailbox[]) {
  const unread = useUnreadCount(mailboxes);
  useEffect(() => {
    setTitleCount(unread);
    return () => {
      setTitleCount(0);
    };
  }, [unread]);
}
