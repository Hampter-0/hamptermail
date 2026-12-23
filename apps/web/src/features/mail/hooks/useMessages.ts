import { useInfiniteQuery } from "@tanstack/react-query";
import { listMessages, type MessageListQuery } from "../mail.api.js";
import { CHECK_MAIL_MS, mailKeys } from "./mail-keys.js";

export function useMessages(query: MessageListQuery) {
  return useInfiniteQuery({
    queryKey: mailKeys.list(query),
    queryFn: ({ pageParam }) => listMessages(query, pageParam),
    initialPageParam: null as number | null,
    getNextPageParam: (page) => page.nextBefore,
    refetchInterval: CHECK_MAIL_MS,
  });
}
