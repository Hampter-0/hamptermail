import type { MyMailbox } from "@hamptermail/shared";
import { useRouter } from "@tanstack/react-router";
import { useEffect, useMemo } from "react";
import { isPhoneApp } from "../../../lib/phone.js";
import { listMessages } from "../../mail/mail.api.js";
import { showNotification } from "../browser-notifications.js";
import { createMailNotifier } from "../mail-notifier.js";
import { readNotificationSettings, useNotificationSettings } from "../notification-settings.js";

async function loadInbox(mailboxId: string) {
  const query = { mailboxId, folder: "INBOX", search: "", filter: "all", group: false } as const;
  return (await listMessages(query, 0)).messages;
}

// No need to tell you about what you're looking at.
function isWanted(mailboxId: string) {
  return !document.hasFocus() && !readNotificationSettings().muted.includes(mailboxId);
}

// Undefined while this tab doesn't have to tell about new mail.
export function useMailNotifier(mailboxes: MyMailbox[], isLeader: boolean) {
  const router = useRouter();
  // The app looks for new mail itself, because it has to do that while it's closed too.
  const isActive = useNotificationSettings().isOn && isLeader && !isPhoneApp();

  const notifier = useMemo(() => {
    if (!isActive) {
      return undefined;
    }
    return createMailNotifier({
      loadInbox,
      isWanted,
      show: showNotification,
      onOpen: (mailboxId, uid) => {
        void router.navigate({
          to: "/mail/$mailboxId",
          params: { mailboxId },
          search: { folder: "INBOX", message: uid },
        });
      },
    });
  }, [isActive, router]);

  useEffect(() => {
    notifier?.follow(mailboxes);
  }, [notifier, mailboxes]);
  return notifier;
}
