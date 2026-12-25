import type { FirebaseKey } from "./firebase-config.js";
import { createGoogleToken } from "./google-token.js";

// Gone means that the app isn't on that phone anymore.
export type SendPush = (deviceToken: string, mailboxId: string) => Promise<"sent" | "gone">;

const TIMEOUT_MS = 15_000;
// For a phone that's off. After a day it finds the mail by itself.
const KEEP_FOR = "86400s";

// Only says in which mailbox to look. Who wrote and what about stays between the phone and us.
export function createPushSender(key: FirebaseKey, request: typeof fetch = fetch): SendPush {
  const token = createGoogleToken(key, request);
  const url = `https://fcm.googleapis.com/v1/projects/${key.projectId}/messages:send`;

  return async (deviceToken, mailboxId) => {
    const message = {
      token: deviceToken,
      data: { mailboxId },
      // High, or a sleeping phone would wait with it.
      android: { priority: "HIGH", ttl: KEEP_FOR, collapse_key: mailboxId },
    };
    const response = await request(url, {
      method: "POST",
      headers: {
        authorization: `Bearer ${await token()}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({ message }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (response.ok) {
      return "sent";
    }
    const answer = await response.text();
    if (response.status === 404 || answer.includes("UNREGISTERED")) {
      return "gone";
    }
    throw new Error(`Google refused a push message with status ${String(response.status)}`);
  };
}
