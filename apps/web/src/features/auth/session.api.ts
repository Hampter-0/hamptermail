import { sessionUserSchema, type SessionUser, type SignInInput } from "@hamptermail/shared";
import { z } from "zod";
import { apiFetch } from "../../lib/api.js";

const sessionResponseSchema = z.object({ user: sessionUserSchema }).nullable();

const signInResponseSchema = z.object({ twoFactorRedirect: z.boolean().default(false) });

// Only a signed-in user is cached; "signed out" is always rechecked so a fresh sign-in is seen.
let cachedUser: SessionUser | undefined;

export async function getSessionUser() {
  if (cachedUser) {
    return cachedUser;
  }
  const response = await apiFetch("/api/auth/get-session");
  cachedUser = sessionResponseSchema.parse(await response.json())?.user;
  return cachedUser;
}

// Says whether a code is still needed to finish signing in.
export async function signIn(input: SignInInput) {
  cachedUser = undefined;
  const response = await apiFetch("/api/auth/sign-in/email", "POST", input);
  return signInResponseSchema.parse(await response.json()).twoFactorRedirect;
}

export async function signOut() {
  await apiFetch("/api/auth/sign-out", "POST", {});
  cachedUser = undefined;
}

export function clearSessionCache() {
  cachedUser = undefined;
}

export async function requestPasswordReset(email: string) {
  await apiFetch("/api/auth/request-password-reset", "POST", { email });
}

export async function resetPassword(token: string, newPassword: string) {
  await apiFetch("/api/auth/reset-password", "POST", { token, newPassword });
}
