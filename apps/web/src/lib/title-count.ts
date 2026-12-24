import { useSyncExternalStore } from "react";

let count = 0;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

// The number in front of the page title, for example the unread mail.
export function setTitleCount(value: number) {
  count = value;
  for (const listener of listeners) {
    listener();
  }
}

export function useTitleCount() {
  return useSyncExternalStore(subscribe, () => count);
}
