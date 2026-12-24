import { accountSchema, type ChangeEmailInput } from "@hamptermail/shared";
import { apiFetch } from "../../lib/api.js";
import { clearSessionCache } from "../auth/session.api.js";

export async function getAccount() {
  const response = await apiFetch("/api/account");
  return accountSchema.parse(await response.json());
}

export async function saveName(name: string) {
  await apiFetch("/api/account/name", "PUT", { name });
  clearSessionCache();
}

export async function changeEmail(input: ChangeEmailInput) {
  await apiFetch("/api/account/email", "PUT", input);
  clearSessionCache();
}

export async function savePicture(picture: Blob) {
  await apiFetch("/api/account/picture", "PUT", picture);
  clearSessionCache();
}

export async function removePicture() {
  await apiFetch("/api/account/picture", "DELETE");
  clearSessionCache();
}
