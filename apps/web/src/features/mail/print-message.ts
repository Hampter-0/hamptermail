import type { Message } from "@hamptermail/shared";
import { cleanHtml } from "./clean-html.js";
import { formatFullDate, fullAddress, subjectLabel } from "./format.js";

// Like the frame you read in: nothing in it can run. It only may open the print window.
const SANDBOX = "allow-same-origin allow-modals";
const REMOVE_AFTER_MS = 5 * 60_000;

const STYLE = `
  .hm-print { margin: 0 0 16px; padding: 0 0 12px; border-bottom: 1px solid #ccc; color: #000; font: 12px/1.5 system-ui, sans-serif; }
  .hm-print h1 { margin: 0 0 8px; font-size: 18px; }
  .hm-print p { margin: 0; }
  .hm-text { font: 12px/1.6 system-ui, sans-serif; white-space: pre-wrap; overflow-wrap: anywhere; }
`;

function bodyDocument({ html, text }: Message, showImages: boolean) {
  const parser = new DOMParser();
  if (html !== null) {
    return parser.parseFromString(cleanHtml(html, showImages).document, "text/html");
  }
  const page = parser.parseFromString("", "text/html");
  const content = page.createElement("div");
  content.className = "hm-text";
  content.textContent = text;
  page.body.append(content);
  return page;
}

// The message with who, when and about what on top. Those are only ever added as text.
export function printDocument(message: Message, showImages: boolean) {
  const page = bodyDocument(message, showImages);
  const header = page.createElement("div");
  header.className = "hm-print";
  const title = page.createElement("h1");
  title.textContent = subjectLabel(message.subject);
  header.append(title);
  const lines = [
    `From: ${message.from.map(fullAddress).join(", ")}`,
    `To: ${message.to.map(fullAddress).join(", ")}`,
    `Date: ${formatFullDate(message.date)}`,
  ];
  if (message.cc.length > 0) {
    lines.splice(2, 0, `Cc: ${message.cc.map(fullAddress).join(", ")}`);
  }
  for (const line of lines) {
    const row = page.createElement("p");
    row.textContent = line;
    header.append(row);
  }
  page.body.prepend(header);

  const style = page.createElement("style");
  style.textContent = STYLE;
  page.head.append(style);
  // Browsers suggest this as the name when you save it as a pdf.
  page.title = subjectLabel(message.subject);
  return `<!doctype html>${page.documentElement.outerHTML}`;
}

export function printMessage(message: Message, showImages: boolean) {
  const frame = document.createElement("iframe");
  frame.setAttribute("sandbox", SANDBOX);
  frame.setAttribute("aria-hidden", "true");
  frame.className = "fixed right-0 bottom-0 size-0 border-0";
  // Fires after the images are in.
  frame.addEventListener("load", () => {
    frame.contentWindow?.addEventListener("afterprint", () => {
      frame.remove();
    });
    frame.contentWindow?.focus();
    frame.contentWindow?.print();
  });
  frame.srcdoc = printDocument(message, showImages);
  document.body.append(frame);
  // For browsers that never say they're done.
  setTimeout(() => {
    frame.remove();
  }, REMOVE_AFTER_MS);
}
