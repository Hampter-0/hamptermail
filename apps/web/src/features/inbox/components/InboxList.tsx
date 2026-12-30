import type { InboxMessage, InboxPage, MyMailbox } from "@hamptermail/shared";
import { linkOptions } from "@tanstack/react-router";
import { LoadMoreButton } from "../../mail/components/LoadMoreButton.js";
import { MailProblem } from "../../mail/components/MailProblem.js";
import { MessageRow } from "../../mail/components/MessageRow.js";
import { mailboxName } from "../../mailboxes/mailbox-name.js";
import { messagesOf, useInboxes } from "../hooks/useInboxes.js";
import type { InboxSearch } from "../inbox-search.js";

interface InboxListProps {
  mailboxes: MyMailbox[];
  place: InboxSearch;
}

export function InboxList({ mailboxes, place }: InboxListProps) {
  const { data, error, refetch, hasNextPage, fetchNextPage, isFetchingNextPage } = useInboxes(
    place.filter ?? "all",
  );
  if (!data && error) {
    return <MailProblem error={error} onRetry={() => void refetch()} />;
  }
  if (!data) {
    return <p className="px-11 py-6 text-sm text-text-muted">Loading…</p>;
  }

  function nameOf(id: string) {
    const mailbox = mailboxes.find((one) => one.id === id);
    return mailbox && mailboxName(mailbox, mailboxes);
  }

  const failedNames = (data.pages[0]?.failed ?? ([] as InboxPage["failed"])).map(
    ({ mailboxId }) => nameOf(mailboxId) ?? "a mailbox",
  );
  const messages = messagesOf(data);

  function row(message: InboxMessage) {
    const { mailboxId, uid } = message;
    return (
      <MessageRow
        key={`${mailboxId} ${String(uid)}`}
        message={message}
        origin={nameOf(mailboxId)}
        link={linkOptions({
          from: "/inbox",
          to: ".",
          search: (previous) => ({
            ...previous,
            mailbox: mailboxId,
            message: uid,
            compose: undefined,
          }),
        })}
        isOpen={place.message === uid && place.mailbox === mailboxId}
        showRecipients={false}
      />
    );
  }

  return (
    <>
      {failedNames.length > 0 && (
        <p role="alert" className="border-b border-border px-4 py-2.5 text-xs text-text-muted">
          Could not open {failedNames.join(", ")}. The rest is up to date.
        </p>
      )}
      {messages.length === 0 && (
        <p className="px-11 py-6 text-sm text-text-muted">No messages here.</p>
      )}
      <ul aria-label="Messages" className="divide-y divide-border">
        {messages.map(row)}
      </ul>
      {hasNextPage && (
        <LoadMoreButton disabled={isFetchingNextPage} onClick={() => void fetchNextPage()} />
      )}
    </>
  );
}
