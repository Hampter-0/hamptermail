import type { InboxMessage, InboxPage, MessageFilter } from "@hamptermail/shared";
import { useInfiniteQuery, type InfiniteData } from "@tanstack/react-query";
import { CHECK_MAIL_MS, mailKeys } from "../../mail/hooks/mail-keys.js";
import { listInboxes } from "../inbox.api.js";

const NONE_LOADED: InboxMessage[] = [];

// New mail pushes older messages to the next page, so one can be in two pages.
export function messagesOf(data: InfiniteData<InboxPage> | undefined) {
  const loaded = data?.pages.flatMap(({ messages }) => messages) ?? [];
  const byPlace = new Map(
    loaded.map((message) => [`${message.mailboxId} ${String(message.uid)}`, message]),
  );
  return [...byPlace.values()].sort((a, b) => b.date.localeCompare(a.date));
}

export function useInboxes(filter: MessageFilter) {
  return useInfiniteQuery({
    queryKey: mailKeys.inbox(filter),
    queryFn: ({ pageParam }) => listInboxes(filter, pageParam),
    initialPageParam: NONE_LOADED,
    getNextPageParam: (lastPage, pages) => {
      if (!lastPage.hasMore) {
        return undefined;
      }
      return pages.flatMap(({ messages }) => messages);
    },
    refetchInterval: CHECK_MAIL_MS,
  });
}
