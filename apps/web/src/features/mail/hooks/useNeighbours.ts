import type { MessagePage } from "@hamptermail/shared";
import { useQueryClient, type InfiniteData } from "@tanstack/react-query";
import { groupMessages, stepFrom } from "../conversations.js";
import type { MessageListQuery } from "../mail.api.js";
import { mailKeys } from "./mail-keys.js";

// Finds the message above or below the open one, in the list as it is right now.
export function useNeighbours(query: MessageListQuery) {
  const client = useQueryClient();
  return (openUid: number | undefined, step: 1 | -1, gone: number[] = []) => {
    const data = client.getQueryData<InfiniteData<MessagePage>>(mailKeys.list(query));
    const groups = groupMessages(data?.pages.flatMap(({ messages }) => messages) ?? []);
    return stepFrom(groups, openUid, step, gone);
  };
}
