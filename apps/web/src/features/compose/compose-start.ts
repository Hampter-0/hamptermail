import type { MailAddress, Message, OutgoingMessage, Upload } from "@hamptermail/shared";
import type { ComposeKind } from "../mail/mail-search.js";
import { formatAddresses } from "./addresses.js";
import { bodyHtml, forwardQuote, replyQuote, splitQuote, textToParagraphs } from "./quote.js";

export interface ComposeFields {
  to: string;
  cc: string;
  bcc: string;
  subject: string;
  html: string;
  quote: string | null;
}

export type ComposeThread = Pick<OutgoingMessage, "inReplyTo" | "references" | "original">;

// What the form starts with.
export interface ComposeStart {
  fields: ComposeFields;
  thread: ComposeThread;
  uploads: Upload[];
  // Pictures inside the text. They only go along while the text still shows them.
  imageIds: string[];
  draftUid: number | null;
}

type MessageStart = Omit<ComposeStart, "uploads" | "imageIds">;

interface Original {
  message: Message;
  folder: string;
  ownAddress: string;
}

const emptyFields: ComposeFields = { to: "", cc: "", bcc: "", subject: "", html: "", quote: null };
const noThread: ComposeThread = { inReplyTo: null, references: [], original: null };

export const newMessage: ComposeStart = {
  fields: emptyFields,
  thread: noThread,
  uploads: [],
  imageIds: [],
  draftUid: null,
};

// Two empty lines above it, so there is room to write.
export function withSignature(start: ComposeStart, signature: string): ComposeStart {
  if (!signature) {
    return start;
  }
  return { ...start, fields: { ...start.fields, html: `<p></p><p></p>${signature}` } };
}

function withPrefix(prefix: "Re" | "Fwd", subject: string) {
  if (subject.toLowerCase().startsWith(`${prefix.toLowerCase()}:`)) {
    return subject;
  }
  return `${prefix}: ${subject}`;
}

function without(addresses: MailAddress[], others: string[]) {
  const known = others.map((address) => address.toLowerCase());
  return addresses.filter(({ address }) => !known.includes(address.toLowerCase()));
}

// Answering something you sent yourself goes to the same people again.
function replyTargets({ from, to, replyTo }: Message, ownAddress: string) {
  if (without(from, [ownAddress]).length === 0) {
    return to;
  }
  if (replyTo.length > 0) {
    return replyTo;
  }
  return from;
}

export function recipientsFor(
  kind: "reply" | "replyAll",
  message: Message,
  ownAddress: string,
): Pick<ComposeFields, "to" | "cc"> {
  const targets = replyTargets(message, ownAddress);
  if (kind === "reply") {
    return { to: formatAddresses(targets), cc: "" };
  }
  const addressesOf = (list: MailAddress[]) => list.map(({ address }) => address);
  const others = without(message.to, [ownAddress, ...addressesOf(targets)]);
  const to = [...targets, ...others];
  const cc = without(message.cc, [ownAddress, ...addressesOf(to)]);
  return { to: formatAddresses(to), cc: formatAddresses(cc) };
}

function replyThread({ messageId, references }: Message): Omit<ComposeThread, "original"> {
  if (!messageId) {
    return { inReplyTo: null, references: [] };
  }
  return { inReplyTo: messageId, references: [...references, messageId] };
}

function draftText({ html, text }: Message) {
  if (html === null) {
    return { html: textToParagraphs(text ?? ""), quote: null };
  }
  return splitQuote(bodyHtml({ html, text }));
}

function startDraft({ message }: Original): MessageStart {
  const { inReplyTo, references, original } = message;
  return {
    fields: {
      to: formatAddresses(message.to),
      cc: formatAddresses(message.cc),
      bcc: formatAddresses(message.bcc),
      subject: message.subject,
      ...draftText(message),
    },
    thread: { inReplyTo, references, original },
    draftUid: message.uid,
  };
}

export function startFrom(kind: Exclude<ComposeKind, "new">, source: Original): MessageStart {
  const { message, folder, ownAddress } = source;
  if (kind === "draft") {
    return startDraft(source);
  }
  if (kind === "forward") {
    return {
      fields: {
        ...emptyFields,
        subject: withPrefix("Fwd", message.subject),
        quote: forwardQuote(message),
      },
      thread: { ...noThread, original: { kind: "forward", folder, uid: message.uid } },
      draftUid: null,
    };
  }
  return {
    fields: {
      ...emptyFields,
      ...recipientsFor(kind, message, ownAddress),
      subject: withPrefix("Re", message.subject),
      quote: replyQuote(message),
    },
    thread: { ...replyThread(message), original: { kind: "reply", folder, uid: message.uid } },
    draftUid: null,
  };
}
