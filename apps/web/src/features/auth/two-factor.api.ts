import { apiFetch } from "../../lib/api.js";
import { clearSessionCache } from "./session.api.js";

export type TwoFactorMethod = "totp" | "backup" | "email";

const verifyPaths: Record<TwoFactorMethod, string> = {
  totp: "/api/auth/two-factor/verify-totp",
  email: "/api/auth/two-factor/verify-otp",
  backup: "/api/auth/two-factor/verify-backup-code",
};

export async function verifyTwoFactor(method: TwoFactorMethod, code: string, trustDevice: boolean) {
  await apiFetch(verifyPaths[method], "POST", { code, trustDevice });
  clearSessionCache();
}

export async function sendEmailCode() {
  await apiFetch("/api/auth/two-factor/send-otp", "POST", {});
}
