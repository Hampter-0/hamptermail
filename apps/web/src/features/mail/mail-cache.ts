import type { ChangeFlagsInput, Message, MessagePage, MessageSummary } from "@hamptermail/shared";
import type { InfiniteData, QueryClient } from "@tanstack/react-query";
import { mailKeys } from "./hooks/mail-keys.js";
import type { FolderLocation } from "./mail.api.js";

type ChangeMessages = (messages: MessageSummary[]) => MessageSummary[];

function updateLists(client: QueryClient, location: FolderLocation, change: ChangeMessages) {
  client.setQueriesData<InfiniteData<MessagePage>>(
    { queryKey: mailKeys.lists(location) },
    (data) => {
      if (!data) {
        return undefined;
      }
      const pages = data.pages.map((page) => ({ ...page, messages: change(page.messages) }));
      return { ...data, pages };
    },
  );
}

export function removeFromLists(client: QueryClient, location: FolderLocation, uids: number[]) {
  updateLists(client, location, (messages) => messages.filter(({ uid }) => !uids.includes(uid)));
}

export function changeInLists(
  client: QueryClient,
  location: FolderLocation,
  uids: number[],
  flags: ChangeFlagsInput,
) {
  updateLists(client, location, (messages) =>
    messages.map((message) => {
      if (!uids.includes(message.uid)) {
        return message;
      }
      return { ...message, ...flags };
    }),
  );
}

export function changeOpenMessages(
  client: QueryClient,
  location: FolderLocation,
  uids: number[],
  flags: ChangeFlagsInput,
) {
  for (const uid of uids) {
    client.setQueryData<Message>(
      mailKeys.message({ ...location, uid }),
      (message) => message && { ...message, ...flags },
    );
  }
}
