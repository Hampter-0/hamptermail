import type { MyMailbox } from "@hamptermail/shared";
import { useQueryClient, type QueryClient } from "@tanstack/react-query";
import { useEffect, useEffectEvent, useState } from "react";
import { becomeLeader } from "../../../lib/tab-leader.js";
import { usePhoneNotifier } from "../../notifications/hooks/usePhoneNotifier.js";
import { useMailNotifier } from "../../notifications/hooks/useMailNotifier.js";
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
  void client.invalidateQueries({ queryKey: mailKeys.inboxes });
  void client.invalidateQueries({ queryKey: mailKeys.folders(mailboxId) });
  void client.invalidateQueries({ queryKey: mailKeys.conversations(mailboxId) });
}

// Shows new mail, and what colleagues do in the inbox, right away.
export function useLiveMail(mailboxes: MyMailbox[]) {
  const client = useQueryClient();
  const [isLeader, setIsLeader] = useState(false);
  const notifier = useMailNotifier(mailboxes, isLeader);
  const checkOnPhone = usePhoneNotifier();

  const onMail = useEffectEvent((mailboxId: string) => {
    refreshInbox(client, mailboxId);
    notifier?.changed(mailboxId);
    checkOnPhone();
  });
  const onReturn = useEffectEvent(() => {
    void client.invalidateQueries({ queryKey: ["messages"] });
    void client.invalidateQueries({ queryKey: mailKeys.inboxes });
    void client.invalidateQueries({ queryKey: ["folders"] });
    notifier?.changed();
  });

  useEffect(() => {
    const stream = openEventStream({
      onMail: (mailboxId) => {
        onMail(mailboxId);
      },
      onReturn: () => {
        onReturn();
      },
    });
    const stopLeading = becomeLeader(() => {
      setIsLeader(true);
      stream.keepOpen();
    });
    return () => {
      stopLeading();
      stream.stop();
    };
  }, []);
}
