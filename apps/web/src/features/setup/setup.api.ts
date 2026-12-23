import { setupStatusSchema, type SetupInput } from "@hamptermail/shared";
import { redirect } from "@tanstack/react-router";
import { apiFetch } from "../../lib/api.js";
import { signIn } from "../auth/session.api.js";

// Setup can only go from required to done, so a "done" answer never needs refetching.
let setupDone = false;

export async function isSetupRequired() {
  if (setupDone) {
    return false;
  }
  const response = await apiFetch("/api/setup");
  const { required } = setupStatusSchema.parse(await response.json());
  setupDone = !required;
  return required;
}

export async function verifySetupCode(code: string) {
  await apiFetch("/api/setup/verify", "POST", { code });
}

export async function completeSetup(input: SetupInput) {
  await apiFetch("/api/setup", "POST", input);
  setupDone = true;
  await signIn({ email: input.email, password: input.password });
}

export function clearSetupStatusCache() {
  setupDone = false;
}

export async function redirectToSetupIfNeeded() {
  if (await isSetupRequired()) {
    throw redirect({ to: "/setup" });
  }
}
