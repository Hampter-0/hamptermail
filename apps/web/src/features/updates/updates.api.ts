import { updateStatusSchema } from "@hamptermail/shared";
import { apiFetch } from "../../lib/api.js";

export async function getUpdateStatus() {
  const response = await apiFetch("/api/updates");
  return updateStatusSchema.parse(await response.json());
}

export async function checkForUpdates() {
  const response = await apiFetch("/api/updates/check", "POST");
  return updateStatusSchema.parse(await response.json());
}
