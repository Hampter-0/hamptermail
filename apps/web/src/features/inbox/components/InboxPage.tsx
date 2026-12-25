import type { InboxPage as InboxData, MyMailbox } from "@hamptermail/shared";
import { useQueryClient, type InfiniteData } from "@tanstack/react-query";
import { MailScreen } from "../../mail/components/MailScreen.js";
import { mailKeys } from "../../mail/hooks/mail-keys.js";
import { NoMailboxes } from "../../home/components/NoMailboxes.js";
import { messagesOf } from "../hooks/useInboxes.js";
import type { InboxSearch } from "../inbox-search.js";
import { InboxPane } from "./InboxPane.js";

interface InboxPageProps {
  mailboxes: MyMailbox[];
  isAdmin: boolean;
  place: InboxSearch;
  onChange: (change: Partial<InboxSearch>) => void;
}

export function InboxPage({ mailboxes, isAdmin, place, onChange }: InboxPageProps) {
  const client = useQueryClient();
  // Without anything open it doesn't matter which one.
  const mailbox = mailboxes.find(({ id }) => id === place.mailbox) ?? mailboxes[0];
  if (!mailbox) {
    return <NoMailboxes isAdmin={isAdmin} />;
  }

  function step(direction: 1 | -1, gone: number[] = []) {
    const key = mailKeys.inbox(place.filter ?? "all");
    const messages = messagesOf(client.getQueryData<InfiniteData<InboxData>>(key));
    const isGone = (index: number) => {
      const found = messages[index];
      return found !== undefined && found.mailboxId === place.mailbox && gone.includes(found.uid);
    };
    const open = messages.findIndex(
      ({ mailboxId, uid }) => mailboxId === place.mailbox && uid === place.message,
    );
    let index = open + direction;
    if (open === -1) {
      index = 0;
    }
    while (isGone(index)) {
      index += direction;
    }
    const next = messages[index];
    if (!next) {
      return false;
    }
    onChange({ mailbox: next.mailboxId, message: next.uid });
    return true;
  }

  const { message, compose, filter } = place;
  return (
    <MailScreen
      mailbox={mailbox}
      place={{ folder: "INBOX", message, compose, filter }}
      onChange={(change) => {
        // Only what this page has in its address.
        const { folder: _folder, search: _search, everywhere: _everywhere, ...rest } = change;
        onChange(rest);
      }}
      onStep={step}
      list={() => <InboxPane mailboxes={mailboxes} place={place} onChange={onChange} />}
    />
  );
}
