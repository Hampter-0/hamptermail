import createDOMPurify from "dompurify";

const purify = createDOMPurify(window);

const SAFE_LINK = /^(https?:|mailto:|tel:)/i;
const REMOTE_CONTENT =
  /(?:src|srcset|background)="\s*(?:https?:)?\/\/|url\([\s"'&quot;]*(?:https?:)?\/\//i;

// Makes long mails grow to their full height and wide ones scroll sideways.
const BASE_STYLE = `
  html, body { height: auto !important; }
  html { overflow-x: auto; overflow-y: hidden; }
  body { font-family: "Inter Variable", system-ui, sans-serif; font-size: 14px; line-height: 1.5; overflow-wrap: anywhere; }
  img { max-width: 100%; }
`;

purify.addHook("afterSanitizeAttributes", (node) => {
  if (node.nodeName !== "A" && node.nodeName !== "AREA") {
    return;
  }
  // Relative links would point at Hamptermail itself.
  if (!SAFE_LINK.test(node.getAttribute("href") ?? "")) {
    node.removeAttribute("href");
    return;
  }
  node.setAttribute("target", "_blank");
  node.setAttribute("rel", "noopener noreferrer");
});

const FORBIDDEN = ["form", "input", "button", "textarea", "select", "option", "dialog"];

// For quoting in your own message. Without styles, because those would change your text too.
export function cleanFragment(html: string) {
  return purify.sanitize(html, { FORBID_TAGS: [...FORBIDDEN, "style"] });
}

function contentPolicy(showRemoteImages: boolean) {
  const images = [`${window.location.origin}/api/my-mailboxes/`, "data:"];
  if (showRemoteImages) {
    images.push("https:", "http:");
  }
  return `default-src 'none'; img-src ${images.join(" ")}; style-src 'unsafe-inline'`;
}

export interface CleanHtml {
  document: string;
  hasRemoteImages: boolean;
}

// Removes scripts and forms. The policy also stops images from other servers, because loading
// those tells the sender that you opened the message.
export function cleanHtml(html: string, showRemoteImages: boolean): CleanHtml {
  const root = purify.sanitize(html, {
    WHOLE_DOCUMENT: true,
    RETURN_DOM: true,
    FORBID_TAGS: FORBIDDEN,
  });
  if (!root) {
    return { document: "", hasRemoteImages: false };
  }
  const hasRemoteImages = REMOTE_CONTENT.test(root.outerHTML);

  const policy = root.ownerDocument.createElement("meta");
  policy.httpEquiv = "Content-Security-Policy";
  policy.content = contentPolicy(showRemoteImages);
  // Without this the sender sees where your webmail is, and some servers refuse the image.
  const referrer = root.ownerDocument.createElement("meta");
  referrer.name = "referrer";
  referrer.content = "no-referrer";
  const style = root.ownerDocument.createElement("style");
  style.textContent = BASE_STYLE;
  // First in the head, so the policy holds for everything after it.
  root.querySelector("head")?.prepend(policy, referrer, style);

  return { document: `<!doctype html>${root.outerHTML}`, hasRemoteImages };
}
