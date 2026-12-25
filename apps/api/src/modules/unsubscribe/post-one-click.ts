import { request } from "node:https";
import { isIP } from "node:net";
import { publicLookup } from "./public-address.js";

// True when the sender of the newsletter accepted it.
export type PostOneClick = (url: string) => Promise<boolean>;

const BODY = "List-Unsubscribe=One-Click";
const TIMEOUT_MS = 10_000;

// The address comes from a stranger, so it may only reach normal websites: no private servers, no
// other ports, and no following to another place. Nothing of the answer is shown to anyone.
export const postOneClick: PostOneClick = (address) => {
  const url = new URL(address);
  const host = url.hostname.replace(/^\[|\]$/g, "");
  if (url.protocol !== "https:" || url.port !== "" || isIP(host) !== 0) {
    return Promise.resolve(false);
  }
  return new Promise((resolve) => {
    const sending = request(
      url,
      {
        method: "POST",
        lookup: publicLookup,
        signal: AbortSignal.timeout(TIMEOUT_MS),
        headers: {
          "content-type": "application/x-www-form-urlencoded",
          "content-length": BODY.length,
          "user-agent": "Mozilla/5.0 (compatible; mail client)",
        },
      },
      (response) => {
        const status = response.statusCode ?? 0;
        response.destroy();
        resolve(status >= 200 && status < 300);
      },
    );
    sending.on("error", () => {
      resolve(false);
    });
    sending.end(BODY);
  });
};
