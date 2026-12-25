import { useInfiniteQuery } from "@tanstack/react-query";
import { searchMessages, type MessageSearchQuery } from "../mail.api.js";
import { mailKeys } from "./mail-keys.js";

export function useSearchResults(query: MessageSearchQuery) {
  return useInfiniteQuery({
    queryKey: mailKeys.search(query),
    queryFn: ({ pageParam }) => searchMessages(query, pageParam),
    initialPageParam: 0,
    getNextPageParam: (lastPage, pages) => {
      if (!lastPage.hasMore) {
        return undefined;
      }
      return pages.flatMap(({ messages }) => messages).length;
    },
    // It keeps the mail server busy, so not every time you come back to this tab.
    refetchOnWindowFocus: false,
  });
}
