import type { MailAddress, MailFolder } from "@hamptermail/shared";

export function formatShortDate(iso: string, now = new Date()) {
  const date = new Date(iso);
  if (date.toDateString() === now.toDateString()) {
    return date.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
  }
  if (date.getFullYear() === now.getFullYear()) {
    return date.toLocaleDateString(undefined, { day: "numeric", month: "short" });
  }
  return date.toLocaleDateString(undefined, { dateStyle: "medium" });
}

export function formatFullDate(iso: string) {
  return new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

export function formatSize(bytes: number) {
  if (bytes < 1000) {
    return `${String(bytes)} B`;
  }
  if (bytes < 1_000_000) {
    return `${String(Math.round(bytes / 1000))} kB`;
  }
  return `${(bytes / 1_000_000).toFixed(1)} MB`;
}

export function subjectLabel(subject: string) {
  if (!subject) {
    return "(no subject)";
  }
  return subject;
}

export function nameOf({ name, address }: MailAddress) {
  if (name) {
    return name;
  }
  return address;
}

export function fullAddress({ name, address }: MailAddress) {
  if (!name) {
    return address;
  }
  return `${name} <${address}>`;
}

export function namesOf(addresses: MailAddress[]) {
  if (addresses.length === 0) {
    return "(unknown)";
  }
  return addresses.map(nameOf).join(", ");
}

export function folderLabel({ role, name }: Pick<MailFolder, "role" | "name">) {
  if (role === "inbox") {
    return "Inbox";
  }
  return name;
}
