import type { MyMailbox } from "@hamptermail/shared";
import { PenLine } from "lucide-react";
import { Button } from "../../../components/ui/Button.js";
import { folderLabel } from "../format.js";
import { useFolders } from "../hooks/useFolders.js";
import { useGrouping } from "../hooks/useGrouping.js";
import type { MailActions } from "../hooks/useMailActions.js";
import type { MailSearch } from "../mail-search.js";
import { FolderMenu } from "./FolderMenu.js";
import { GroupingButton } from "./GroupingButton.js";
import { MessageFilters } from "./MessageFilters.js";
import { MessageList } from "./MessageList.js";
import { MessageSearch } from "./MessageSearch.js";
import { RefreshButton } from "./RefreshButton.js";

interface ListPaneProps {
  mailbox: MyMailbox;
  place: MailSearch;
  actions: MailActions;
  onChange: (change: Partial<MailSearch>) => void;
}

export function ListPane({ mailbox, place, actions, onChange }: ListPaneProps) {
  const { data: folders = [] } = useFolders(mailbox.id);
  const folder = folders.find(({ path }) => path === place.folder);
  const { search = "", filter = "all" } = place;
  const { isGrouped, toggle } = useGrouping();
  // While searching you want the messages themselves.
  const canGroup = filter === "all" && !search;
  const group = isGrouped && canGroup;
  const location = { mailboxId: mailbox.id, folder: place.folder };

  let title = place.folder;
  if (folder) {
    title = folderLabel(folder);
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
            <RefreshButton location={location} />
            {folder && (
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
          onSearch={(value) => {
            onChange({ search: value || undefined, message: undefined });
          }}
        />
        <div className="flex items-center justify-between">
          <MessageFilters
            value={filter}
            onChange={(value) => {
              onChange({ filter: value, message: undefined });
            }}
          />
          {canGroup && <GroupingButton isGrouped={isGrouped} onClick={toggle} />}
        </div>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <MessageList
          // A selection belongs to what you're looking at.
          key={`${place.folder} ${filter} ${search} ${String(group)}`}
          query={{ ...location, search, filter, group }}
          openUid={place.message}
          actions={actions}
          canMove={mailbox.rights.canDelete}
        />
      </div>
    </>
  );
}
