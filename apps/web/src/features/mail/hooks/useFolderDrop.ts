import type { MailFolder } from "@hamptermail/shared";
import { useState, useSyncExternalStore, type DragEvent } from "react";
import { currentDrag, endDrag, subscribeToDrag } from "../message-drag.js";

// Lets you drop messages on a folder of the same mailbox.
export function useFolderDrop(mailboxId: string, folder: MailFolder) {
  const drag = useSyncExternalStore(subscribeToDrag, currentDrag);
  const [isOver, setIsOver] = useState(false);
  const canDrop = drag?.mailboxId === mailboxId && drag.folder !== folder.path;

  return {
    isOver: canDrop && isOver,
    handlers: {
      onDragOver: (event: DragEvent) => {
        if (!canDrop) {
          return;
        }
        event.preventDefault();
        event.dataTransfer.dropEffect = "move";
        setIsOver(true);
      },
      onDragLeave: (event: DragEvent) => {
        // Going to the icon or the name isn't leaving.
        const next = event.relatedTarget;
        if (next instanceof Node && event.currentTarget.contains(next)) {
          return;
        }
        setIsOver(false);
      },
      onDrop: (event: DragEvent) => {
        setIsOver(false);
        if (!canDrop) {
          return;
        }
        event.preventDefault();
        endDrag();
        drag.onDrop(folder);
      },
    },
  };
}
