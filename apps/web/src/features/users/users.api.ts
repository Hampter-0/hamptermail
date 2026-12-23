import {
  inviteSchema,
  managedUserSchema,
  type InviteUserInput,
  type UpdateUserInput,
} from "@hamptermail/shared";
import { z } from "zod";
import { apiFetch } from "../../lib/api.js";
import { clearSessionCache } from "../auth/session.api.js";

export async function listUsers() {
  const response = await apiFetch("/api/users");
  return z.array(managedUserSchema).parse(await response.json());
}

export async function inviteUser(input: InviteUserInput) {
  const response = await apiFetch("/api/users", "POST", input);
  return inviteSchema.parse(await response.json());
}

export async function inviteAgain(id: string) {
  const response = await apiFetch(`/api/users/${id}/invite`, "POST");
  return inviteSchema.parse(await response.json());
}

export async function updateUser(id: string, input: UpdateUserInput) {
  await apiFetch(`/api/users/${id}`, "PUT", input);
  // It may have been your own name.
  clearSessionCache();
}

export async function removeUser(id: string) {
  await apiFetch(`/api/users/${id}`, "DELETE");
}
