import {
  mailboxSchema,
  myMailboxSchema,
  type LinkMailboxInput,
  type MailboxAccess,
  type SaveSignatureInput,
  type UpdateMailboxInput,
} from "@hamptermail/shared";
import { z } from "zod";
import { apiFetch } from "../../lib/api.js";

export async function listMyMailboxes() {
  const response = await apiFetch("/api/my-mailboxes");
  return z.array(myMailboxSchema).parse(await response.json());
}

export async function saveSignature(id: string, input: SaveSignatureInput) {
  await apiFetch(`/api/my-mailboxes/${id}/signature`, "PUT", input);
}

export async function listMailboxes() {
  const response = await apiFetch("/api/mailboxes");
  return z.array(mailboxSchema).parse(await response.json());
}

export async function linkMailbox(input: LinkMailboxInput) {
  await apiFetch("/api/mailboxes", "POST", input);
}

export async function updateMailbox(id: string, input: UpdateMailboxInput) {
  await apiFetch(`/api/mailboxes/${id}`, "PUT", input);
}

export async function saveMailboxAccess(id: string, access: MailboxAccess[]) {
  await apiFetch(`/api/mailboxes/${id}/access`, "PUT", { access });
}

export async function unlinkMailbox(id: string) {
  await apiFetch(`/api/mailboxes/${id}`, "DELETE");
}
