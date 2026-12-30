import type { MessageSummary, MyMailbox } from "@hamptermail/shared";
import { namesOf, subjectLabel } from "../mail/format.js";
import { mailboxName } from "../mailboxes/mailbox-name.js";
import type { BrowserNotification } from "./browser-notifications.js";
import { lastMailOf, newSince, type LastMail } from "./new-mail.js";

interface MailNotifierOptions {
  // The newest messages in the inbox.
  loadInbox: (mailboxId: string) => Promise<MessageSummary[]>;
  isWanted: (mailboxId: string) => boolean;
  show: (notification: BrowserNotification) => void;
  // Without a uid it's about the whole inbox.
  onOpen: (mailboxId: string, uid?: number) => void;
}

const MAX_AT_ONCE = 3;

// An event only says that something changed, so this finds out whether that's new mail.
export function createMailNotifier({ loadInbox, isWanted, show, onOpen }: MailNotifierOptions) {
  let mailboxes: MyMailbox[] = [];
  const lastMail = new Map<string, LastMail>();
  const checks = new Map<string, Promise<void>>();

  function announce(mailbox: MyMailbox, messages: MessageSummary[]) {
    const { id } = mailbox;
    const name = mailboxName(mailbox, mailboxes);
    if (messages.length > MAX_AT_ONCE) {
      show({
        title: name,
        body: `${String(messages.length)} new messages`,
        tag: id,
        onClick: () => {
          onOpen(id);
        },
      });
      return;
    }
    // The newest last, so it ends up on top.
    for (const { uid, from, subject } of messages.toReversed()) {
      show({
        title: namesOf(from),
        body: `${subjectLabel(subject)}\n${name}`,
        tag: `${id} ${String(uid)}`,
        onClick: () => {
          onOpen(id, uid);
        },
      });
    }
  }

  async function lookAt(mailbox: MyMailbox) {
    const messages = await loadInbox(mailbox.id);
    const last = lastMail.get(mailbox.id);
    lastMail.set(mailbox.id, lastMailOf(messages, last));
    // The first time everything is new to us.
    if (last && isWanted(mailbox.id)) {
      announce(mailbox, newSince(messages, last));
    }
  }

  // One after the other, or two events in a row would tell about the same mail twice.
  function check(mailbox: MyMailbox) {
    const previous = checks.get(mailbox.id) ?? Promise.resolve();
    const next = previous
      .then(() => lookAt(mailbox))
      .catch(() => {
        // The next event tries again.
      });
    checks.set(mailbox.id, next);
  }

  return {
    follow: (current: MyMailbox[]) => {
      mailboxes = current;
      for (const mailbox of current.filter(({ id }) => !checks.has(id))) {
        check(mailbox);
      }
    },
    // Without an id anything can have changed.
    changed: (mailboxId?: string) => {
      for (const mailbox of mailboxes) {
        if (!mailboxId || mailbox.id === mailboxId) {
          check(mailbox);
        }
      }
    },
  };
}

export type MailNotifier = ReturnType<typeof createMailNotifier>;
