import { updateContactSchema, type UpdateContactInput } from "@hamptermail/shared";
import { decodeFile } from "./decode-file.js";
import { parseLine, splitValue, unescapeValue, type VcardLine } from "./parse-line.js";

const MAX_NAME_LENGTH = 200;

export interface ReadVcards {
  contacts: UpdateContactInput[];
  // People without an email address you can use.
  skipped: number;
}

function valueOf(lines: VcardLine[], wanted: string) {
  return lines.find(({ name, value }) => name === wanted && value.trim())?.value;
}

function nameOf(lines: VcardLine[]) {
  const full = unescapeValue(valueOf(lines, "FN") ?? "");
  if (full) {
    return full;
  }
  const [family, given, middle, prefix, suffix] = splitValue(valueOf(lines, "N") ?? "");
  const name = [prefix, given, middle, family, suffix].filter(Boolean).join(" ");
  if (name) {
    return name;
  }
  return splitValue(valueOf(lines, "ORG") ?? "")[0] ?? "";
}

// Someone with two addresses becomes two contacts.
function toContacts(lines: VcardLine[]) {
  const name = nameOf(lines).slice(0, MAX_NAME_LENGTH);
  const contacts: UpdateContactInput[] = [];
  for (const line of lines.filter((item) => item.name === "EMAIL")) {
    const address = unescapeValue(line.value).replace(/^mailto:/i, "");
    const contact = updateContactSchema.safeParse({ name: name || address, address });
    if (contact.success) {
      contacts.push(contact.data);
    }
  }
  return contacts;
}

function readCards(text: string) {
  // In the old quoted-printable way a long line ends with "=".
  const whole = text.replace(/^[^:\n]*QUOTED-PRINTABLE[^:\n]*:(?:.*=\r?\n)+/gim, (value) =>
    value.replace(/=\r?\n/g, ""),
  );
  const cards: VcardLine[][] = [];
  let card: VcardLine[] | undefined;
  for (const raw of whole.split(/\r\n|\r|\n/)) {
    const line = parseLine(raw);
    if (line?.name === "BEGIN" && line.value.trim().toUpperCase() === "VCARD") {
      card = [];
      cards.push(card);
    } else if (line) {
      card?.push(line);
    }
  }
  return cards;
}

export function readVcards(file: ArrayBuffer): ReadVcards {
  const contacts = new Map<string, UpdateContactInput>();
  let skipped = 0;
  for (const card of readCards(decodeFile(file))) {
    const found = toContacts(card);
    if (found.length === 0) {
      skipped += 1;
    }
    for (const contact of found) {
      contacts.set(contact.address, contacts.get(contact.address) ?? contact);
    }
  }
  return { contacts: [...contacts.values()], skipped };
}
