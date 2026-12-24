import { randomBytes } from "node:crypto";
import type { Auth } from "../auth/auth.js";
import type { InviteLinks } from "./users.service.js";

export const INVITE_TTL_DAYS = 7;
const HOUR_MS = 60 * 60 * 1000;

// An invite is a password reset link that lasts longer: choosing a password activates the account.
export function createInviteLinks(
  auth: Auth,
  appUrl: string,
  hours = INVITE_TTL_DAYS * 24,
): InviteLinks {
  return async (userId) => {
    const token = randomBytes(32).toString("base64url");
    const { internalAdapter } = await auth.$context;
    await internalAdapter.createVerificationValue({
      identifier: `reset-password:${token}`,
      value: userId,
      expiresAt: new Date(Date.now() + hours * HOUR_MS),
    });
    return `${appUrl}/reset-password?token=${token}`;
  };
}
