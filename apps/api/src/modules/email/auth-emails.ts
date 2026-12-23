import { APP_NAME } from "@hamptermail/shared";
import type { Env } from "../../config/env.js";
import type { AuthEmails } from "../auth/auth-emails.js";
import { RESET_TOKEN_TTL_SECONDS } from "../auth/auth.js";
import { describeDevice } from "../devices/device-label.js";
import type { Mailer } from "./mailer.js";
import { newSignInEmail } from "./templates/new-sign-in.js";
import { passkeyAddedEmail } from "./templates/passkey-added.js";
import { passwordChangedEmail } from "./templates/password-changed.js";
import { resetPasswordEmail } from "./templates/reset-password.js";
import { twoFactorDisabledEmail } from "./templates/two-factor-disabled.js";

function formatTime(date: Date) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZoneName: "short",
    timeZone: "UTC",
  }).format(date);
}

export function createAuthEmails(mailer: Mailer, env: Env): AuthEmails {
  const brand = {
    name: APP_NAME,
    appUrl: env.APP_URL,
    logoUrl: `${env.APP_URL}/email-logo.png`,
  };

  return {
    sendResetPassword: (user, token) =>
      mailer.send(
        resetPasswordEmail({
          brand,
          to: user.email,
          name: user.name,
          url: `${env.APP_URL}/reset-password?token=${encodeURIComponent(token)}`,
          expiresInMinutes: RESET_TOKEN_TTL_SECONDS / 60,
        }),
      ),
    sendPasswordChanged: (user) =>
      mailer.send(passwordChangedEmail({ brand, to: user.email, name: user.name })),
    sendTwoFactorDisabled: (user) =>
      mailer.send(twoFactorDisabledEmail({ brand, to: user.email, name: user.name })),
    sendPasskeyAdded: (user) =>
      mailer.send(passkeyAddedEmail({ brand, to: user.email, name: user.name })),
    sendNewSignIn: (user, session) =>
      mailer.send(
        newSignInEmail({
          brand,
          to: user.email,
          name: user.name,
          device: describeDevice(session.userAgent).label,
          ipAddress: session.ipAddress ?? null,
          when: formatTime(session.createdAt),
        }),
      ),
  };
}
