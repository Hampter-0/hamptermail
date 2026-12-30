import { useSyncExternalStore } from "react";
import { z } from "zod";

const STORAGE_KEY = "hamptermail-closed-domains";
const domainsSchema = z.array(z.string());
const listeners = new Set<() => void>();

function parse(stored: string | null) {
  try {
    return domainsSchema.parse(JSON.parse(stored ?? "[]"));
  } catch {
    return [];
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function read() {
  return localStorage.getItem(STORAGE_KEY);
}

// Kept in this browser, so the sidebar looks the same next time.
export function toggleDomain(domain: string) {
  const closed = parse(read());
  let next = [...closed, domain];
  if (closed.includes(domain)) {
    next = closed.filter((name) => name !== domain);
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  for (const listener of listeners) {
    listener();
  }
}

export function useIsDomainClosed(domain: string) {
  return parse(useSyncExternalStore(subscribe, read)).includes(domain);
}
