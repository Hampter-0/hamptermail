import type { MailFolder } from "@hamptermail/shared";

// The messages someone is dragging. The list and the sidebar are far apart, so this is between them.
export interface MessageDrag {
  mailboxId: string;
  folder: string;
  onDrop: (folder: MailFolder) => void;
}

let current: MessageDrag | undefined;
const listeners = new Set<() => void>();

function change(drag: MessageDrag | undefined) {
  current = drag;
  for (const listener of listeners) {
    listener();
  }
}

export function currentDrag() {
  return current;
}

export function subscribeToDrag(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function endDrag() {
  window.removeEventListener("dragend", endDrag);
  window.removeEventListener("pointerdown", endDrag);
  change(undefined);
}

export function startDrag(drag: MessageDrag) {
  window.addEventListener("dragend", endDrag);
  // A row that disappears while you drag it never tells that you let go.
  window.addEventListener("pointerdown", endDrag);
  change(drag);
}
