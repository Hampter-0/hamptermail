import type { ListedMessage } from "@hamptermail/shared";
import type { DragEvent } from "react";
import { setDragLabel } from "../drag-label.js";
import { folderLabel, subjectLabel } from "../format.js";
import type { FolderLocation } from "../mail.api.js";
import { startDrag } from "../message-drag.js";
import type { MailActions } from "./useMailActions.js";

interface MessageDragOptions {
  location: FolderLocation;
  messages: ListedMessage[];
  selected: number[];
  actions: MailActions;
}

// Returns what to do when someone starts dragging a row.
export function useMessageDrag({ location, messages, selected, actions }: MessageDragOptions) {
  // A ticked row takes the others that are ticked along.
  function uidsFor(row: number[]) {
    if (row.every((uid) => selected.includes(uid))) {
      return selected;
    }
    return row;
  }

  function label(uids: number[]) {
    if (uids.length > 1) {
      return `${String(uids.length)} messages`;
    }
    return subjectLabel(messages.find(({ uid }) => uid === uids[0])?.subject ?? "");
  }

  return (row: number[], event: DragEvent) => {
    const uids = uidsFor(row);
    // Only our own folders should take it, so no address of the message goes along.
    event.dataTransfer.clearData();
    event.dataTransfer.setData("application/x-hamptermail", "messages");
    event.dataTransfer.effectAllowed = "move";
    setDragLabel(event.dataTransfer, label(uids));
    startDrag({
      ...location,
      onDrop: (folder) => {
        actions.move(uids, { folder: folder.path }, folderLabel(folder));
      },
    });
  };
}
