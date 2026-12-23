import type { ChangeFlagsInput, Message, MessagePage } from "@hamptermail/shared";
import { useMutation, useQueryClient, type InfiniteData } from "@tanstack/react-query";
import { changeFlags, type MessageLocation } from "../mail.api.js";
import { mailKeys } from "./mail-keys.js";

function changeInPage(page: MessagePage, uid: number, flags: ChangeFlagsInput): MessagePage {
  const messages = page.messages.map((message) => {
    if (message.uid !== uid) {
      return message;
    }
    return { ...message, ...flags };
  });
  return { ...page, messages };
}

export function useChangeFlags(location: MessageLocation) {
  const client = useQueryClient();
  const messageKey = mailKeys.message(location);
  const listsKey = mailKeys.lists(location);

  return useMutation({
    mutationFn: (flags: ChangeFlagsInput) => changeFlags(location, flags),
    // Show it right away instead of waiting for the mail server.
    onMutate: (flags) => {
      client.setQueryData<Message>(messageKey, (message) => message && { ...message, ...flags });
      client.setQueriesData<InfiniteData<MessagePage>>(
        { queryKey: listsKey },
        (data) =>
          data && {
            ...data,
            pages: data.pages.map((page) => changeInPage(page, location.uid, flags)),
          },
      );
    },
    onError: async () => {
      await client.invalidateQueries({ queryKey: messageKey });
      await client.invalidateQueries({ queryKey: listsKey });
    },
    onSettled: () => client.invalidateQueries({ queryKey: mailKeys.folders(location.mailboxId) }),
  });
}
