import type { ReadVcards } from "./vcard/read-vcards.js";

function countText(count: number) {
  if (count === 1) {
    return "1 contact";
  }
  return `${String(count)} contacts`;
}

export function foundText({ contacts, skipped }: ReadVcards) {
  if (contacts.length === 0) {
    return "There are no email addresses in this file.";
  }
  if (skipped === 0) {
    return `${countText(contacts.length)} found.`;
  }
  return `${countText(contacts.length)} found. ${String(skipped)} without an email address left out.`;
}

export function importedText({ added, known }: { added: number; known: number }) {
  if (known === 0) {
    return `Added ${countText(added)}.`;
  }
  return `Added ${countText(added)}. ${String(known)} already there, and not changed.`;
}
