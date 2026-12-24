import { originalMessageSchema, type OriginalMessage } from "@hamptermail/shared";
import type { FetchMessageObject } from "imapflow";

// Only in drafts: remembers what it's an answer to until you send it.
export const ORIGINAL_HEADER = "x-hamptermail-original";

export const threadFields = { headers: ["references", ORIGINAL_HEADER] };

const MAX_REFERENCES = 50;

function headerValue(headers: string, name: string) {
  // A long header continues on lines that start with a space.
  const unfolded = headers.replace(/\r?\n[ \t]+/g, " ");
  const line = unfolded.split(/\r?\n/).find((item) => item.toLowerCase().startsWith(`${name}:`));
  return line?.slice(name.length + 1).trim();
}

export function originalToHeader(original: OriginalMessage) {
  return encodeURIComponent(JSON.stringify(original));
}

function parseOriginal(value: string | undefined) {
  if (!value) {
    return null;
  }
  try {
    // Folding can add spaces, and the encoded value has none of its own.
    const json: unknown = JSON.parse(decodeURIComponent(value.replace(/\s/g, "")));
    return originalMessageSchema.safeParse(json).data ?? null;
  } catch {
    return null;
  }
}

function messageIds(value = "") {
  return value.match(/<[^\s<>]{1,900}>/g) ?? [];
}

export function threadOf({ envelope, headers }: FetchMessageObject) {
  const text = headers?.toString() ?? "";
  return {
    messageId: messageIds(envelope?.messageId)[0] ?? null,
    inReplyTo: messageIds(envelope?.inReplyTo)[0] ?? null,
    references: messageIds(headerValue(text, "references")).slice(-MAX_REFERENCES),
    original: parseOriginal(headerValue(text, ORIGINAL_HEADER)),
  };
}
