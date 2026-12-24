import { useQueryClient, type QueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { openEventStream } from "../event-stream.js";
import { mailKeys } from "./mail-keys.js";

const BUSY_MS = 500;

function refreshInbox(client: QueryClient, mailboxId: string) {
  // While something you did is still on its way, the mail server would give the old state back.
  if (client.isMutating() > 0) {
    window.setTimeout(() => {
      refreshInbox(client, mailboxId);
    }, BUSY_MS);
    return;
  }
  void client.invalidateQueries({ queryKey: mailKeys.lists({ mailboxId, folder: "INBOX" }) });
  void client.invalidateQueries({ queryKey: mailKeys.folders(mailboxId) });
  void client.invalidateQueries({ queryKey: mailKeys.conversations(mailboxId) });
}

// Shows new mail, and what colleagues do in the inbox, right away.
export function useLiveMail() {
  const client = useQueryClient();
  useEffect(
    () =>
      openEventStream({
        onMail: (mailboxId) => {
          refreshInbox(client, mailboxId);
        },
        onReturn: () => {
          void client.invalidateQueries({ queryKey: ["messages"] });
          void client.invalidateQueries({ queryKey: ["folders"] });
        },
      }),
    [client],
  );
}
