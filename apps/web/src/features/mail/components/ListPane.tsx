import type { MyMailbox } from "@hamptermail/shared";
import { PenLine } from "lucide-react";
import { Button } from "../../../components/ui/Button.js";
import { useChangePreferences, usePreferences } from "../../preferences/hooks/usePreferences.js";
import { folderLabel } from "../format.js";
import { useFolders } from "../hooks/useFolders.js";
import type { MailActions } from "../hooks/useMailActions.js";
import type { MessageListQuery } from "../mail.api.js";
import { searchesEverywhere, type MailSearch } from "../mail-search.js";
import { EverywhereButton } from "./EverywhereButton.js";
import { FolderMenu } from "./FolderMenu.js";
import { GroupingButton } from "./GroupingButton.js";
import { MessageFilters } from "./MessageFilters.js";
import { MessageList } from "./MessageList.js";
import { MessageSearch } from "./MessageSearch.js";
import { RefreshButton } from "./RefreshButton.js";
import { SearchResults } from "./SearchResults.js";

interface ListPaneProps {
  mailbox: MyMailbox;
  place: MailSearch;
  query: MessageListQuery;
  actions: MailActions;
  onChange: (change: Partial<MailSearch>) => void;
}

export function ListPane({ mailbox, place, query, actions, onChange }: ListPaneProps) {
  const { data: folders = [] } = useFolders(mailbox.id);
  const folder = folders.find(({ path }) => path === place.folder);
  const { search, filter, group } = query;
  const { groupConversations } = usePreferences();
  const { change } = useChangePreferences();
  // While searching you want the messages themselves.
  const canGroup = filter === "all" && !search;
  const location = { mailboxId: mailbox.id, folder: place.folder };

  const isEverywhere = searchesEverywhere(place);

  let title = place.folder;
  let searchLabel = "Search this folder";
  if (folder) {
    title = folderLabel(folder);
  }
  if (isEverywhere) {
    title = "All folders";
    searchLabel = "Search all folders";
  }

  function searchEverywhere(wanted: boolean) {
    onChange({ everywhere: wanted || undefined, message: undefined });
  }

  return (
    <>
      <header className="space-y-3 border-b border-border p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h1 className="truncate font-semibold">{title}</h1>
            <p className="truncate text-xs text-text-muted">{mailbox.address}</p>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            {!isEverywhere && <RefreshButton location={location} />}
            {folder && !isEverywhere && (
              <FolderMenu
                mailbox={mailbox}
                folder={folder}
                folders={folders}
                actions={actions}
                onOpen={(path) => {
                  onChange({ folder: path, message: undefined });
                }}
              />
            )}
            {mailbox.rights.canSend && (
              <Button
                size="sm"
                data-shortcut="c"
                onClick={() => {
                  onChange({ compose: { kind: "new" } });
                }}
              >
                <PenLine />
                New
              </Button>
            )}
          </div>
        </div>
        <MessageSearch
          value={search}
          label={searchLabel}
          onSearch={(value) => {
            if (!value) {
              onChange({ search: undefined, everywhere: undefined, message: undefined });
              return;
            }
            onChange({ search: value, message: undefined });
          }}
        />
        <div className="flex items-center justify-between">
          <MessageFilters
            value={filter}
            onChange={(value) => {
              onChange({ filter: value, message: undefined });
            }}
          />
          {search && (
            <EverywhereButton
              isOn={isEverywhere}
              onClick={() => {
                searchEverywhere(!isEverywhere);
              }}
            />
          )}
          {canGroup && (
            <GroupingButton
              isGrouped={groupConversations}
              onClick={() => {
                change({ groupConversations: !groupConversations });
              }}
            />
          )}
        </div>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {isEverywhere && <SearchResults query={query} place={place} />}
        {!isEverywhere && (
          <MessageList
            // A selection belongs to what you're looking at.
            key={`${place.folder} ${filter} ${search} ${String(group)}`}
            query={query}
            openUid={place.message}
            actions={actions}
            canMove={mailbox.rights.canDelete}
            onSearchEverywhere={() => {
              searchEverywhere(true);
            }}
          />
        )}
      </div>
    </>
  );
}
