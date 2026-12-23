import {
  mailFolderSchema,
  messagePageSchema,
  messageSchema,
  type ChangeFlagsInput,
  type MessageFilter,
} from "@hamptermail/shared";
import { z } from "zod";
import { apiFetch } from "../../lib/api.js";

export interface FolderLocation {
  mailboxId: string;
  folder: string;
}

export interface MessageLocation extends FolderLocation {
  uid: number;
}

export interface MessageListQuery extends FolderLocation {
  search: string;
  filter: MessageFilter;
}

function messageUrl({ mailboxId, folder, uid }: MessageLocation, path = "") {
  const query = new URLSearchParams({ folder });
  return `/api/my-mailboxes/${mailboxId}/messages/${String(uid)}${path}?${query.toString()}`;
}

export function attachmentUrl(location: MessageLocation, part: string) {
  return messageUrl(location, `/attachments/${part}`);
}

export async function listFolders(mailboxId: string) {
  const response = await apiFetch(`/api/my-mailboxes/${mailboxId}/folders`);
  return z.array(mailFolderSchema).parse(await response.json());
}

export async function listMessages(
  { mailboxId, folder, search, filter }: MessageListQuery,
  before: number | null,
) {
  const query = new URLSearchParams({ folder, search, filter });
  if (before) {
    query.set("before", String(before));
  }
  const response = await apiFetch(`/api/my-mailboxes/${mailboxId}/messages?${query.toString()}`);
  return messagePageSchema.parse(await response.json());
}

export async function readMessage(location: MessageLocation) {
  const response = await apiFetch(messageUrl(location));
  return messageSchema.parse(await response.json());
}

export async function changeFlags(location: MessageLocation, flags: ChangeFlagsInput) {
  await apiFetch(messageUrl(location), "PATCH", flags);
}
