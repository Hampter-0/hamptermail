import type { MessageListQuery } from "../mail.api.js";
import { Button } from "../../../components/ui/Button.js";
import { useMessages } from "../hooks/useMessages.js";
import { MailProblem } from "./MailProblem.js";
import { MessageRow } from "./MessageRow.js";

interface MessageListProps {
  query: MessageListQuery;
  openUid?: number;
  showRecipients: boolean;
}

function emptyText({ search, filter }: MessageListQuery) {
  if (search || filter !== "all") {
    return "Nothing found.";
  }
  return "No messages here.";
}

export function MessageList({ query, openUid, showRecipients }: MessageListProps) {
  const { data, error, refetch, hasNextPage, fetchNextPage, isFetchingNextPage } =
    useMessages(query);

  if (!data && error) {
    return <MailProblem error={error} onRetry={() => void refetch()} />;
  }
  if (!data) {
    return <p className="px-7 py-6 text-sm text-text-muted">Loading…</p>;
  }

  const messages = data.pages.flatMap((page) => page.messages);
  if (messages.length === 0) {
    return <p className="px-7 py-6 text-sm text-text-muted">{emptyText(query)}</p>;
  }
  return (
    <>
      <ul aria-label="Messages" className="divide-y divide-border">
        {messages.map((message) => (
          <MessageRow
            key={message.uid}
            message={message}
            isOpen={message.uid === openUid}
            showRecipients={showRecipients}
          />
        ))}
      </ul>
      {hasNextPage && (
        <div className="border-t border-border p-3">
          <Button
            variant="ghost"
            size="sm"
            className="w-full"
            disabled={isFetchingNextPage}
            onClick={() => void fetchNextPage()}
          >
            Load older messages
          </Button>
        </div>
      )}
    </>
  );
}
