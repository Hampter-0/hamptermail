import type { MessagePage, SearchPage } from "@hamptermail/shared";
import { useQueryClient, type InfiniteData } from "@tanstack/react-query";
import { groupMessages, stepFrom } from "../conversations.js";
import type { MessageListQuery } from "../mail.api.js";
import { searchesEverywhere, type MailSearch } from "../mail-search.js";
import { mailKeys } from "./mail-keys.js";

type Place = Pick<MailSearch, "folder" | "message">;

// Finds the message above or below the open one, in the list as it is right now.
export function useNeighbours(query: MessageListQuery, place: MailSearch) {
  const client = useQueryClient();
  const { folder, message: openUid } = place;

  function inResults(step: 1 | -1, gone: number[]): Place | undefined {
    const data = client.getQueryData<InfiniteData<SearchPage>>(mailKeys.search(query));
    const results = data?.pages.flatMap(({ messages }) => messages) ?? [];
    const isGone = (index: number) =>
      results[index]?.folder === folder && gone.includes(results[index].uid);
    const open = results.findIndex((found) => found.folder === folder && found.uid === openUid);
    let index = open + step;
    if (open === -1) {
      index = 0;
    }
    while (isGone(index)) {
      index += step;
    }
    const next = results[index];
    return next && { folder: next.folder, message: next.uid };
  }

  return (step: 1 | -1, gone: number[] = []): Place | undefined => {
    if (searchesEverywhere(place)) {
      return inResults(step, gone);
    }
    const data = client.getQueryData<InfiniteData<MessagePage>>(mailKeys.list(query));
    const groups = groupMessages(data?.pages.flatMap(({ messages }) => messages) ?? []);
    const uid = stepFrom(groups, openUid, step, gone);
    if (uid === undefined) {
      return undefined;
    }
    return { folder, message: uid };
  };
}
