import type { ListedMessage, MailFolder } from "@hamptermail/shared";
import { useScheduled } from "../../schedule/hooks/useScheduled.js";
import { groupMessages } from "../conversations.js";
import type { MailActions } from "../hooks/useMailActions.js";
import { useMessageDrag } from "../hooks/useMessageDrag.js";
import { useSelection } from "../hooks/useSelection.js";
import type { FolderLocation } from "../mail.api.js";
import { ConversationRows } from "./ConversationRows.js";
import { MoveActions } from "./MoveActions.js";
import { ReadToggle } from "./ReadToggle.js";
import { SelectionBar } from "./SelectionBar.js";

interface MessageItemsProps {
  messages: ListedMessage[];
  openUid?: number;
  folders: MailFolder[];
  location: FolderLocation;
  actions: MailActions;
  canMove: boolean;
}

export function MessageItems({
  messages,
  openUid,
  folders,
  location,
  actions,
  canMove,
}: MessageItemsProps) {
  const { selected, toggle, toggleAll, clear } = useSelection(messages.map(({ uid }) => uid));
  const drag = useMessageDrag({ location, messages, selected, actions });
  let onDragStart: typeof drag | undefined;
  if (canMove) {
    onDragStart = drag;
  }
  const role = folders.find(({ path }) => path === location.folder)?.role;
  const scheduled = useScheduled(location.mailboxId, role === "drafts");
  const planned = scheduled.filter(({ problem }) => problem === null);
  const sendTimes = new Map(planned.map(({ draftUid, sendAt }) => [draftUid, sendAt]));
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
              currentFolder={location.folder}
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
            sendTimes={sendTimes}
            onToggle={toggle}
            onDragStart={onDragStart}
          />
        ))}
      </ul>
    </>
  );
}
