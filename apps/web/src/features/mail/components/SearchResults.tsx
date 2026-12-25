import type { ConversationMessage, MailFolder } from "@hamptermail/shared";
import { linkOptions } from "@tanstack/react-router";
import { folderLabel } from "../format.js";
import { useFolders } from "../hooks/useFolders.js";
import { useSearchResults } from "../hooks/useSearchResults.js";
import type { MessageSearchQuery } from "../mail.api.js";
import type { MailSearch } from "../mail-search.js";
import { LoadMoreButton } from "./LoadMoreButton.js";
import { MailProblem } from "./MailProblem.js";
import { MessageRow } from "./MessageRow.js";

interface SearchResultsProps {
  query: MessageSearchQuery;
  place: MailSearch;
}

function describeFolder(folders: MailFolder[], path: string) {
  const folder = folders.find((other) => other.path === path);
  if (!folder) {
    return { label: path, showRecipients: false };
  }
  const showRecipients = folder.role === "sent" || folder.role === "drafts";
  return { label: folderLabel(folder), showRecipients };
}

// What was found in every folder of the mailbox. The list stays while you open messages from it.
export function SearchResults({ query, place }: SearchResultsProps) {
  const { data: folders = [] } = useFolders(query.mailboxId);
  const { data, error, refetch, hasNextPage, fetchNextPage, isFetchingNextPage } =
    useSearchResults(query);

  if (!data && error) {
    return <MailProblem error={error} onRetry={() => void refetch()} />;
  }
  if (!data) {
    return <p className="px-11 py-6 text-sm text-text-muted">Searching every folder…</p>;
  }

  function row(message: ConversationMessage) {
    const folder = describeFolder(folders, message.folder);
    return (
      <MessageRow
        key={`${message.folder} ${String(message.uid)}`}
        message={message}
        origin={folder.label}
        link={linkOptions({
          from: "/mail/$mailboxId",
          to: ".",
          search: (previous) => ({
            ...previous,
            folder: message.folder,
            message: message.uid,
            compose: undefined,
          }),
        })}
        isOpen={place.message === message.uid && place.folder === message.folder}
        showRecipients={folder.showRecipients}
      />
    );
  }

  const messages = data.pages.flatMap((page) => page.messages);
  if (messages.length === 0) {
    return <p className="px-11 py-6 text-sm text-text-muted">Nothing found in any folder.</p>;
  }
  return (
    <>
      <ul aria-label="Search results" className="divide-y divide-border">
        {messages.map(row)}
      </ul>
      {hasNextPage && (
        <LoadMoreButton disabled={isFetchingNextPage} onClick={() => void fetchNextPage()} />
      )}
    </>
  );
}
