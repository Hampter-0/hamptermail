import type { Message } from "@hamptermail/shared";
import { cleanFragment } from "../mail/clean-html.js";
import { formatFullDate, fullAddress } from "../mail/format.js";

const QUOTE_ATTRIBUTE = "data-hamptermail-quote";
// Mail apps ignore style sheets, so the line on the left has to be right here.
const REPLY_STYLE = "margin:0;padding-left:1em;border-left:2px solid #cccccc";

function escapeHtml(text: string) {
  const element = document.createElement("div");
  element.textContent = text;
  return element.innerHTML;
}

export function bodyHtml({ html, text }: Pick<Message, "html" | "text">) {
  if (html !== null) {
    return cleanFragment(html);
  }
  return `<div style="white-space:pre-wrap">${escapeHtml(text ?? "")}</div>`;
}

// A plain text draft from another mail app, in the form the editor knows.
export function textToParagraphs(text: string) {
  return text
    .trimEnd()
    .split(/\r?\n/)
    .map((line) => `<p>${escapeHtml(line)}</p>`)
    .join("");
}

export function replyQuote(message: Message) {
  const sender = message.from.map(fullAddress).join(", ");
  const intro = escapeHtml(`On ${formatFullDate(message.date)}, ${sender} wrote:`);
  return `<p>${intro}</p><blockquote style="${REPLY_STYLE}">${bodyHtml(message)}</blockquote>`;
}

export function forwardQuote(message: Message) {
  const lines = [
    "---------- Forwarded message ----------",
    `From: ${message.from.map(fullAddress).join(", ")}`,
    `Date: ${formatFullDate(message.date)}`,
    `Subject: ${message.subject}`,
    `To: ${message.to.map(fullAddress).join(", ")}`,
  ];
  if (message.cc.length > 0) {
    lines.push(`Cc: ${message.cc.map(fullAddress).join(", ")}`);
  }
  return `<p>${lines.map(escapeHtml).join("<br>")}</p>${bodyHtml(message)}`;
}

// Your own text and the quote are one message, but only your own text goes in the editor.
export function joinQuote(html: string, quote: string | null) {
  // Mail apps give an empty paragraph no height.
  const text = html.replaceAll("<p></p>", "<p><br></p>");
  if (!quote) {
    return text;
  }
  return `${text}<div ${QUOTE_ATTRIBUTE}="">${quote}</div>`;
}

export function splitQuote(html: string) {
  const { body } = new DOMParser().parseFromString(html, "text/html");
  // The first is the outermost: there can be older ones inside it.
  const element = body.querySelector(`[${QUOTE_ATTRIBUTE}]`);
  element?.remove();
  return {
    html: body.innerHTML.replaceAll("<p><br></p>", "<p></p>"),
    quote: element?.innerHTML ?? null,
  };
}
