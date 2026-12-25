import { createSign } from "node:crypto";
import { z } from "zod";
import type { FirebaseKey } from "./firebase-config.js";

const TOKEN_URL = "https://oauth2.googleapis.com/token";
const SCOPE = "https://www.googleapis.com/auth/firebase.messaging";
const LIFETIME_SECONDS = 3600;
// A new one a bit early, so it can't run out on the way.
const MARGIN_MS = 5 * 60_000;
const TIMEOUT_MS = 15_000;

const answerSchema = z.object({ access_token: z.string(), expires_in: z.number() });

function encode(value: object) {
  return Buffer.from(JSON.stringify(value)).toString("base64url");
}

function signedRequest({ email, privateKey }: FirebaseKey, now: number) {
  const seconds = Math.floor(now / 1000);
  const claims = {
    iss: email,
    scope: SCOPE,
    aud: TOKEN_URL,
    iat: seconds,
    exp: seconds + LIFETIME_SECONDS,
  };
  const content = `${encode({ alg: "RS256", typ: "JWT" })}.${encode(claims)}`;
  const signature = createSign("RSA-SHA256").update(content).sign(privateKey, "base64url");
  return `${content}.${signature}`;
}

// Trades the key of the server for a pass that works for an hour.
export function createGoogleToken(key: FirebaseKey, request: typeof fetch) {
  let current: { value: string; until: number } | undefined;

  return async () => {
    if (current && Date.now() < current.until) {
      return current.value;
    }
    const response = await request(TOKEN_URL, {
      method: "POST",
      body: new URLSearchParams({
        grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
        assertion: signedRequest(key, Date.now()),
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) {
      throw new Error(`Google refused the key with status ${String(response.status)}`);
    }
    const answer = answerSchema.parse(await response.json());
    current = {
      value: answer.access_token,
      until: Date.now() + answer.expires_in * 1000 - MARGIN_MS,
    };
    return current.value;
  };
}
