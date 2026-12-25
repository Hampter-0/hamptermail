import { useSyncExternalStore } from "react";
import { z } from "zod";

const STORAGE_KEY = "hamptermail-notifications";

const settingsSchema = z.object({
  isOn: z.boolean(),
  // Mailboxes you don't want to hear about.
  muted: z.array(z.string()),
  // Only for the app on a phone.
  staysConnected: z.boolean().default(true),
});

export type NotificationSettings = z.infer<typeof settingsSchema>;

const listeners = new Set<() => void>();

function parse(stored: string | null): NotificationSettings {
  try {
    return settingsSchema.parse(JSON.parse(stored ?? ""));
  } catch {
    return { isOn: false, muted: [], staysConnected: true };
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // This one is for changes in other tabs.
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export function readNotificationSettings() {
  return parse(localStorage.getItem(STORAGE_KEY));
}

// Kept in this browser, just like the permission.
export function changeNotificationSettings(change: Partial<NotificationSettings>) {
  const settings = { ...readNotificationSettings(), ...change };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  for (const listener of listeners) {
    listener();
  }
}

export function useNotificationSettings() {
  return parse(useSyncExternalStore(subscribe, () => localStorage.getItem(STORAGE_KEY)));
}
