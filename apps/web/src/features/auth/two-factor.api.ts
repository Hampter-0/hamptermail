import { apiFetch } from "../../lib/api.js";
import { clearSessionCache } from "./session.api.js";

export type TwoFactorMethod = "totp" | "backup";

const verifyPaths: Record<TwoFactorMethod, string> = {
  totp: "/api/auth/two-factor/verify-totp",
  backup: "/api/auth/two-factor/verify-backup-code",
};

export async function verifyTwoFactor(method: TwoFactorMethod, code: string, trustDevice: boolean) {
  await apiFetch(verifyPaths[method], "POST", { code, trustDevice });
  clearSessionCache();
}
