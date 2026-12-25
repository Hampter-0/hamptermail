import { EMAIL_ADDRESS, type Unsubscribe } from "@hamptermail/shared";

export const unsubscribeHeaders = ["list-unsubscribe", "list-unsubscribe-post"];

export interface UnsubscribeMail {
  address: string;
  subject: string;
  body: string;
}

function valueOf(headers: string, name: string) {
  // A long header continues on lines that start with a space.
  const lines = headers.replace(/\r?\n[ \t]+/g, " ").split(/\r?\n/);
  const line = lines.find((item) => item.toLowerCase().startsWith(`${name}:`));
  return line?.slice(name.length + 1).trim() ?? "";
}

function addressesIn(headers: string) {
  const list = valueOf(headers, "list-unsubscribe").matchAll(/<([^<>]{1,4000})>/g);
  return [...list].flatMap(([, address = ""]) => {
    // Folding can add spaces, and an address has none of its own.
    const url = URL.parse(address.replace(/\s/g, ""));
    return url ?? [];
  });
}

function decode(text: string) {
  try {
    return decodeURIComponent(text);
  } catch {
    // A broken newsletter shouldn't stop you from reading it.
    return "";
  }
}

export function mailToSend(headers: string): UnsubscribeMail | undefined {
  const url = addressesIn(headers).find(({ protocol }) => protocol === "mailto:");
  if (!url) {
    return undefined;
  }
  const address = decode(url.pathname);
  if (!EMAIL_ADDRESS.test(address)) {
    return undefined;
  }
  return {
    address,
    subject: (url.searchParams.get("subject") ?? "unsubscribe").slice(0, 1000),
    body: (url.searchParams.get("body") ?? "").slice(0, 10_000),
  };
}

// The easiest way this newsletter offers. Null when it isn't one.
export function unsubscribeOption(headers: string): Unsubscribe | null {
  const page = addressesIn(headers).find(({ protocol }) => protocol === "https:");
  const oneClick = /^list-unsubscribe=one-click$/i.test(valueOf(headers, "list-unsubscribe-post"));
  if (page && oneClick) {
    return { kind: "click", url: page.href };
  }
  if (mailToSend(headers)) {
    return { kind: "mail" };
  }
  if (page) {
    return { kind: "link", url: page.href };
  }
  return null;
}
