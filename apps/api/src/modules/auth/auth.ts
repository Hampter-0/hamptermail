import { APP_NAME, PASSWORD_MIN_LENGTH } from "@hamptermail/shared";
import { account, session, user, verification, type Database } from "@hamptermail/db";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { createAuthMiddleware } from "better-auth/api";
import type { Env } from "../../config/env.js";
import type { DevicesRepository } from "../devices/devices.repository.js";
import type { AuthEmails } from "./auth-emails.js";
import { newDeviceNotice } from "./new-device.js";

export const RESET_TOKEN_TTL_SECONDS = 60 * 60;

export function createAuth(db: Database, env: Env, emails: AuthEmails, devices: DevicesRepository) {
  return betterAuth({
    appName: APP_NAME,
    baseURL: env.APP_URL,
    basePath: "/api/auth",
    secret: env.AUTH_SECRET,
    trustedOrigins: [env.APP_URL],
    database: drizzleAdapter(db, {
      provider: "pg",
      schema: { user, session, account, verification },
    }),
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
      onPasswordReset: ({ user }) => emails.sendPasswordChanged(user),
    },
    hooks: { after: createAuthMiddleware(newDeviceNotice(devices, emails)) },
    advanced: { database: { generateId: "uuid" } },
    telemetry: { enabled: false },
  });
}

export type Auth = ReturnType<typeof createAuth>;
