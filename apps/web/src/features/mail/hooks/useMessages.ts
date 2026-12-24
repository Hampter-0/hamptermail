import { useInfiniteQuery } from "@tanstack/react-query";
import { listMessages, type MessageListQuery } from "../mail.api.js";
import { CHECK_MAIL_MS, mailKeys } from "./mail-keys.js";

export function useMessages(query: MessageListQuery) {
  return useInfiniteQuery({
    queryKey: mailKeys.list(query),
    queryFn: ({ pageParam }) => listMessages(query, pageParam),
    initialPageParam: 0,
    getNextPageParam: (lastPage, pages) => {
      if (!lastPage.hasMore) {
        return undefined;
      }
      // Counted here, because messages you move away leave the pages too.
      return pages.flatMap((page) => page.messages).length;
    },
    refetchInterval: CHECK_MAIL_MS,
  });
}
