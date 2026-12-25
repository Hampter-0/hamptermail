import { Button } from "../../../components/ui/Button.js";
import { useFolders } from "../hooks/useFolders.js";
import type { MailActions } from "../hooks/useMailActions.js";
import { useMessages } from "../hooks/useMessages.js";
import type { MessageListQuery } from "../mail.api.js";
import { MailProblem } from "./MailProblem.js";
import { MessageItems } from "./MessageItems.js";

interface MessageListProps {
  query: MessageListQuery;
  openUid?: number;
  actions: MailActions;
  canMove: boolean;
}

function emptyText({ search, filter }: MessageListQuery) {
  if (search || filter !== "all") {
    return "Nothing found.";
  }
  return "No messages here.";
}

export function MessageList({ query, openUid, actions, canMove }: MessageListProps) {
  const { data: folders = [] } = useFolders(query.mailboxId);
  const { data, error, refetch, hasNextPage, fetchNextPage, isFetchingNextPage } =
    useMessages(query);

  if (!data && error) {
    return <MailProblem error={error} onRetry={() => void refetch()} />;
  }
  if (!data) {
    return <p className="px-11 py-6 text-sm text-text-muted">Loading…</p>;
  }

  // New mail pushes older messages to the next page, so one can be in two pages.
  const loaded = data.pages.flatMap((page) => page.messages);
  const messages = [...new Map(loaded.map((message) => [message.uid, message])).values()];
  return (
    <>
      {messages.length === 0 && (
        <p className="px-11 py-6 text-sm text-text-muted">{emptyText(query)}</p>
      )}
      <MessageItems
        messages={messages}
        openUid={openUid}
        folders={folders}
        location={{ mailboxId: query.mailboxId, folder: query.folder }}
        actions={actions}
        canMove={canMove}
      />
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
