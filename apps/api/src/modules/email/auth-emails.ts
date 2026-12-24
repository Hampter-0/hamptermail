import type { Env } from "../../config/env.js";
import type { AuthEmails } from "../auth/auth-emails.js";
import { RESET_TOKEN_TTL_SECONDS } from "../auth/auth.js";
import { SIGN_IN_CODE_MINUTES } from "../auth/plugins.js";
import { describeDevice } from "../devices/device-label.js";
import { emailBrand } from "./email-brand.js";
import type { Mailer } from "./mailer.js";
import { emailChangedEmail } from "./templates/email-changed.js";
import { newSignInEmail } from "./templates/new-sign-in.js";
import { passkeyAddedEmail } from "./templates/passkey-added.js";
import { passwordChangedEmail } from "./templates/password-changed.js";
import { resetPasswordEmail } from "./templates/reset-password.js";
import { signInCodeEmail } from "./templates/sign-in-code.js";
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
  const brand = emailBrand(env);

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
    sendSignInCode: (user, code) =>
      mailer.send(
        signInCodeEmail({
          brand,
          to: user.email,
          name: user.name,
          code,
          expiresInMinutes: SIGN_IN_CODE_MINUTES,
        }),
      ),
    sendEmailChanged: (user, newAddress) =>
      mailer.send(emailChangedEmail({ brand, to: user.email, name: user.name, newAddress })),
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
