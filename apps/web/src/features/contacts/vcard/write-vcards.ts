import type { UpdateContactInput } from "@hamptermail/shared";

function escapeValue(value: string) {
  return value.replace(/[\\;,]/g, "\\$&").replace(/\s+/g, " ");
}

// Version 3, because every address book reads that one.
export function writeVcards(contacts: UpdateContactInput[]) {
  const lines = contacts.flatMap(({ name, address }) => [
    "BEGIN:VCARD",
    "VERSION:3.0",
    // Nobody can tell which part of a name is the last name, so it stays in one piece.
    `N:;${escapeValue(name)};;;`,
    `FN:${escapeValue(name)}`,
    `EMAIL;TYPE=INTERNET:${escapeValue(address)}`,
    "END:VCARD",
  ]);
  return `${lines.join("\r\n")}\r\n`;
}
