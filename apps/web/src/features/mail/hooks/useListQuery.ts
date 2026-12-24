import { usePreferences } from "../../preferences/hooks/usePreferences.js";
import type { MessageListQuery } from "../mail.api.js";
import type { MailSearch } from "../mail-search.js";

// Which list belongs to this place in a mailbox.
export function useListQuery(mailboxId: string, place: MailSearch): MessageListQuery {
  const { groupConversations } = usePreferences();
  const { folder, search = "", filter = "all" } = place;
  // While searching you want the messages themselves.
  const group = groupConversations && filter === "all" && !search;
  return { mailboxId, folder, search, filter, group };
}
