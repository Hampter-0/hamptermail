import { serverAccountsSchema, type CreateAccountInput } from "@hamptermail/shared";
import { apiFetch } from "../../lib/api.js";

export async function getServerAccounts() {
  const response = await apiFetch("/api/server-accounts");
  return serverAccountsSchema.parse(await response.json());
}

export async function createServerAccount(input: CreateAccountInput) {
  await apiFetch("/api/server-accounts", "POST", input);
}

export async function changeServerPassword(mailboxId: string, password: string) {
  await apiFetch(`/api/mailboxes/${mailboxId}/server-password`, "PUT", { password });
}

export async function deleteServerAccount(mailboxId: string) {
  await apiFetch(`/api/mailboxes/${mailboxId}/server-account`, "DELETE");
}
