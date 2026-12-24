import { EMAIL_ADDRESS, type MailAddress } from "@hamptermail/shared";

const NEEDS_QUOTES = /[",;<>()@]/;
// Commas and semicolons, but not the ones in "Vos, Ada".
const SEPARATORS = /[,;\n](?=(?:[^"]*"[^"]*")*[^"]*$)/;
const NAME_AND_ADDRESS = /^(.*)<([^<>]*)>$/;

function formatAddress({ name, address }: MailAddress) {
  if (!name || name === address) {
    return address;
  }
  if (NEEDS_QUOTES.test(name)) {
    return `"${name.replaceAll('"', "'")}" <${address}>`;
  }
  return `${name} <${address}>`;
}

export function formatAddresses(addresses: MailAddress[]) {
  return addresses
    .filter(({ address }) => address)
    .map(formatAddress)
    .join(", ");
}

function parseAddress(text: string): MailAddress {
  const [, name = "", address] = NAME_AND_ADDRESS.exec(text) ?? [];
  if (address === undefined) {
    return { name: "", address: text };
  }
  return { name: name.trim().replace(/^"|"$/g, "").slice(0, 200), address: address.trim() };
}

export function parseAddresses(text: string) {
  const items = text
    .split(SEPARATORS)
    .map((item) => item.trim())
    .filter(Boolean);
  const parsed = items.map(parseAddress);
  return {
    valid: parsed.filter(({ address }) => EMAIL_ADDRESS.test(address)),
    invalid: items.filter((_item, index) => !EMAIL_ADDRESS.test(parsed[index]?.address ?? "")),
  };
}

export function isAddress(text: string) {
  return EMAIL_ADDRESS.test(text);
}

// The one address the cursor is in, between the separators around it.
export function typedAt(text: string, cursor: number) {
  let start = 0;
  let end = text.length;
  for (const { index } of text.matchAll(new RegExp(SEPARATORS, "g"))) {
    if (index >= cursor) {
      end = index;
      break;
    }
    start = index + 1;
  }
  return { start, end, text: text.slice(start, end).trim() };
}

// Ends with a comma, ready for the next one.
export function completeAddress(text: string, cursor: number, person: MailAddress) {
  const { start, end } = typedAt(text, cursor);
  let before = text.slice(0, start);
  if (before) {
    before = `${before} `;
  }
  const completed = `${before}${formatAddress(person)}, `;
  const after = text.slice(end).replace(/^[,;\s]+/, "");
  return { value: completed + after, cursor: completed.length };
}
