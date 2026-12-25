import {
  savedDraftSchema,
  sentMessageSchema,
  uploadSchema,
  type HoldMessageInput,
  type OutgoingMessage,
} from "@hamptermail/shared";
import { z } from "zod";
import { apiFetch } from "../../lib/api.js";
import type { MessageLocation } from "../mail/mail.api.js";

function baseUrl(mailboxId: string) {
  return `/api/my-mailboxes/${mailboxId}`;
}

export function uploadUrl(mailboxId: string, id: string) {
  return `${baseUrl(mailboxId)}/uploads/${id}`;
}

export async function sendMessage(mailboxId: string, message: OutgoingMessage) {
  const response = await apiFetch(`${baseUrl(mailboxId)}/send`, "POST", message);
  return sentMessageSchema.parse(await response.json());
}

// Once this is done the server has it, and sends it even when this page closes.
export async function holdMessage(mailboxId: string, message: HoldMessageInput) {
  await apiFetch(`${baseUrl(mailboxId)}/held`, "POST", message);
}

export async function waitForHeldMessage(mailboxId: string, id: string) {
  const response = await apiFetch(`${baseUrl(mailboxId)}/held/${id}/result`);
  return sentMessageSchema.parse(await response.json());
}

// Fails when it left already.
export async function takeBackMessage(mailboxId: string, id: string) {
  await apiFetch(`${baseUrl(mailboxId)}/held/${id}`, "DELETE");
}

export async function saveDraft(mailboxId: string, message: OutgoingMessage) {
  const response = await apiFetch(`${baseUrl(mailboxId)}/drafts`, "POST", message);
  return savedDraftSchema.parse(await response.json()).draftUid;
}

export async function removeDraft(mailboxId: string, uid: number) {
  await apiFetch(`${baseUrl(mailboxId)}/drafts/${String(uid)}`, "DELETE");
}

export async function addUpload(mailboxId: string, file: File) {
  // The real type goes in a header: the server only takes plain bytes here.
  const bytes = new Blob([file], { type: "application/octet-stream" });
  const response = await apiFetch(`${baseUrl(mailboxId)}/uploads`, "POST", bytes, {
    "x-file-name": encodeURIComponent(file.name),
    "x-file-type": file.type,
  });
  return uploadSchema.parse(await response.json());
}

export async function copyAttachments(location: MessageLocation, parts: string[]) {
  if (parts.length === 0) {
    return [];
  }
  const query = new URLSearchParams({ folder: location.folder });
  const url = `${baseUrl(location.mailboxId)}/uploads/copy?${query.toString()}`;
  const response = await apiFetch(url, "POST", { uid: location.uid, parts });
  return z.array(uploadSchema).parse(await response.json());
}
