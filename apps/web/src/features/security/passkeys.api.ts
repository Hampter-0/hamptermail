import {
  startRegistration,
  type PublicKeyCredentialCreationOptionsJSON,
} from "@simplewebauthn/browser";
import { z } from "zod";
import { apiFetch } from "../../lib/api.js";
import { getPasskeyOptions } from "../auth/passkey.api.js";

const passkeySchema = z.object({
  id: z.string(),
  name: z.string().nullish(),
  createdAt: z.coerce.date(),
});

export type Passkey = z.infer<typeof passkeySchema>;

export async function listPasskeys() {
  const response = await apiFetch("/api/auth/passkey/list-user-passkeys");
  return z.array(passkeySchema).parse(await response.json());
}

export async function addPasskey(name: string) {
  const optionsJSON = await getPasskeyOptions("generate-register-options");
  const response = await startRegistration({
    optionsJSON: optionsJSON as unknown as PublicKeyCredentialCreationOptionsJSON,
  });
  await apiFetch("/api/auth/passkey/verify-registration", "POST", { response, name });
}

export async function removePasskey(id: string) {
  await apiFetch("/api/auth/passkey/delete-passkey", "POST", { id });
}
