import { Button } from "../../../components/ui/Button.js";
import { useFolders } from "../hooks/useFolders.js";
import type { MailActions } from "../hooks/useMailActions.js";
import { useMessages } from "../hooks/useMessages.js";
import type { MessageListQuery } from "../mail.api.js";
import { LoadMoreButton } from "./LoadMoreButton.js";
import { MailProblem } from "./MailProblem.js";
import { MessageItems } from "./MessageItems.js";

interface MessageListProps {
  query: MessageListQuery;
  openUid?: number;
  actions: MailActions;
  canMove: boolean;
  onSearchEverywhere: () => void;
}

function emptyText({ search, filter }: MessageListQuery) {
  if (search || filter !== "all") {
    return "Nothing found.";
  }
  return "No messages here.";
}

export function MessageList({
  query,
  openUid,
  actions,
  canMove,
  onSearchEverywhere,
}: MessageListProps) {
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
        <div className="space-y-3 px-11 py-6 text-sm text-text-muted">
          <p>{emptyText(query)}</p>
          {query.search && (
            <Button variant="secondary" size="sm" onClick={onSearchEverywhere}>
              Search all folders
            </Button>
          )}
        </div>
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
        <LoadMoreButton disabled={isFetchingNextPage} onClick={() => void fetchNextPage()} />
      )}
    </>
  );
}
