import { APP_NAME, PASSWORD_MIN_LENGTH } from "@hamptermail/shared";
import {
  account,
  eq,
  passkey,
  session,
  twoFactor,
  user,
  verification,
  type Database,
} from "@hamptermail/db";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { createAuthMiddleware } from "better-auth/api";
import type { Env } from "../../config/env.js";
import type { AccountRepository } from "../account/account.repository.js";
import type { DevicesRepository } from "../devices/devices.repository.js";
import type { AuthEmails } from "./auth-emails.js";
import { newDeviceNotice } from "./new-device.js";
import { authPlugins } from "./plugins.js";
import { securityNotices } from "./security-notices.js";

export const RESET_TOKEN_TTL_SECONDS = 60 * 60;

async function markVerified(db: Database, userId: string) {
  await db.update(user).set({ emailVerified: true }).where(eq(user.id, userId));
}

function afterHooks(emails: AuthEmails, devices: DevicesRepository) {
  const notices = securityNotices(emails);
  const newDevice = newDeviceNotice(devices, emails);
  return createAuthMiddleware(async (ctx) => {
    await notices(ctx);
    await newDevice(ctx);
  });
}

interface AuthDeps {
  emails: AuthEmails;
  devices: DevicesRepository;
  accounts: Pick<AccountRepository, "usesApp">;
}

export function createAuth(db: Database, env: Env, { emails, devices, accounts }: AuthDeps) {
  return betterAuth({
    appName: APP_NAME,
    baseURL: env.APP_URL,
    basePath: "/api/auth",
    secret: env.AUTH_SECRET,
    trustedOrigins: [env.APP_URL],
    database: drizzleAdapter(db, {
      provider: "pg",
      schema: { user, session, account, verification, twoFactor, passkey },
    }),
    // We have our own routes for these, with more checks.
    disabledPaths: ["/update-user", "/change-email"],
    user: {
      additionalFields: {
        role: { type: "string", input: false, defaultValue: "user" },
      },
    },
    emailAndPassword: {
      enabled: true,
      // Accounts come from the setup wizard and the admin, never from open sign-up.
      disableSignUp: true,
      minPasswordLength: PASSWORD_MIN_LENGTH,
      resetPasswordTokenExpiresIn: RESET_TOKEN_TTL_SECONDS,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: ({ user, token }) => emails.sendResetPassword(user, token),
      onPasswordReset: async ({ user }) => {
        // Someone who was invited just chose their first password.
        if (!user.emailVerified) {
          await markVerified(db, user.id);
          return;
        }
        await emails.sendPasswordChanged(user);
      },
    },
    hooks: { after: afterHooks(emails, devices) },
    plugins: authPlugins(emails, accounts),
    advanced: { database: { generateId: "uuid" } },
    telemetry: { enabled: false },
  });
}

export type Auth = ReturnType<typeof createAuth>;
