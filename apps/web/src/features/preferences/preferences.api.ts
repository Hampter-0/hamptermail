import { preferencesSchema, type ChangePreferencesInput } from "@hamptermail/shared";
import { apiFetch } from "../../lib/api.js";

export async function fetchPreferences() {
  const response = await apiFetch("/api/preferences");
  return preferencesSchema.parse(await response.json());
}

export async function changePreferences(input: ChangePreferencesInput) {
  await apiFetch("/api/preferences", "PATCH", input);
}
