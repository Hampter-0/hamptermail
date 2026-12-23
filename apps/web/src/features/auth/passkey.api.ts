import { browserSupportsWebAuthn, startAuthentication } from "@simplewebauthn/browser";
import { z } from "zod";
import { apiFetch } from "../../lib/api.js";
import { clearSessionCache } from "./session.api.js";

// Only the part we'd notice missing; the browser checks the rest.
const optionsSchema = z.looseObject({ challenge: z.string() });

// Browsers only offer passkeys on https and on localhost.
export function passkeysSupported() {
  return browserSupportsWebAuthn();
}

export async function getPasskeyOptions(path: string) {
  const response = await apiFetch(`/api/auth/passkey/${path}`);
  return optionsSchema.parse(await response.json());
}

export async function signInWithPasskey() {
  const optionsJSON = await getPasskeyOptions("generate-authenticate-options");
  const response = await startAuthentication({ optionsJSON });
  await apiFetch("/api/auth/passkey/verify-authentication", "POST", { response });
  clearSessionCache();
}
