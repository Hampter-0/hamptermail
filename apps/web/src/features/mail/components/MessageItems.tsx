import type { ListedMessage, MailFolder } from "@hamptermail/shared";
import { groupMessages } from "../conversations.js";
import type { MailActions } from "../hooks/useMailActions.js";
import { useSelection } from "../hooks/useSelection.js";
import { ConversationRows } from "./ConversationRows.js";
import { MoveActions } from "./MoveActions.js";
import { ReadToggle } from "./ReadToggle.js";
import { SelectionBar } from "./SelectionBar.js";

interface MessageItemsProps {
  messages: ListedMessage[];
  openUid?: number;
  folders: MailFolder[];
  currentFolder: string;
  actions: MailActions;
  canMove: boolean;
}

export function MessageItems({
  messages,
  openUid,
  folders,
  currentFolder,
  actions,
  canMove,
}: MessageItemsProps) {
  const { selected, toggle, toggleAll, clear } = useSelection(messages.map(({ uid }) => uid));
  const role = folders.find(({ path }) => path === currentFolder)?.role;
  const hasUnread = messages.some(({ uid, seen }) => !seen && selected.includes(uid));

  return (
    <>
      {selected.length > 0 && (
        <SelectionBar
          count={selected.length}
          isAll={selected.length === messages.length}
          onToggleAll={toggleAll}
        >
          <ReadToggle
            hasUnread={hasUnread}
            onChange={(seen) => {
              actions.changeFlags(selected, { seen });
              clear();
            }}
          />
          {canMove && (
            <MoveActions
              uids={selected}
              folders={folders}
              currentFolder={currentFolder}
              actions={actions}
            />
          )}
        </SelectionBar>
      )}
      <ul aria-label="Messages" className="divide-y divide-border">
        {groupMessages(messages).map((group) => (
          <ConversationRows
            key={group.id}
            group={group}
            openUid={openUid}
            selected={selected}
            showRecipients={role === "sent" || role === "drafts"}
            onToggle={toggle}
          />
        ))}
      </ul>
    </>
  );
}
