import { z } from "zod";
import { apiFetch } from "../../lib/api.js";
import { clearSessionCache } from "../auth/session.api.js";

const backupCodesSchema = z.object({ backupCodes: z.array(z.string()) });
const setupSchema = backupCodesSchema.extend({ totpURI: z.string() });

export type AuthenticatorSetup = z.infer<typeof setupSchema>;

export async function startAuthenticatorSetup(password: string) {
  const response = await apiFetch("/api/auth/two-factor/enable", "POST", {
    password,
    method: "totp",
  });
  return setupSchema.parse(await response.json());
}

export async function confirmAuthenticator(code: string) {
  await apiFetch("/api/auth/two-factor/verify-totp", "POST", { code });
  clearSessionCache();
}

export async function turnOffTwoFactor(password: string) {
  await apiFetch("/api/auth/two-factor/disable", "POST", { password });
  clearSessionCache();
}

export async function newBackupCodes(password: string) {
  const response = await apiFetch("/api/auth/two-factor/generate-backup-codes", "POST", {
    password,
  });
  return backupCodesSchema.parse(await response.json()).backupCodes;
}
