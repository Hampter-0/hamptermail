import {
  conversationMessageSchema,
  mailFolderSchema,
  messagePageSchema,
  messageSchema,
  movedMessagesSchema,
  savedFolderSchema,
  searchPageSchema,
  type ChangeFlagsInput,
  type MessageFilter,
  type MoveTarget,
  type SaveFolderInput,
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
  // Puts messages that belong together in one conversation.
  group: boolean;
}

export type MessageSearchQuery = Pick<MessageListQuery, "mailboxId" | "search" | "filter">;

export function messageUrl({ mailboxId, folder, uid }: MessageLocation, path = "") {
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

function folderUrl({ mailboxId, folder }: FolderLocation, action = "") {
  const query = new URLSearchParams({ folder });
  return `/api/my-mailboxes/${mailboxId}/folders${action}?${query.toString()}`;
}

export async function createFolder(mailboxId: string, input: SaveFolderInput) {
  await apiFetch(`/api/my-mailboxes/${mailboxId}/folders`, "POST", input);
}

export async function changeFolder(location: FolderLocation, input: SaveFolderInput) {
  const response = await apiFetch(folderUrl(location), "PUT", input);
  return savedFolderSchema.parse(await response.json());
}

export async function removeFolder(location: FolderLocation) {
  await apiFetch(folderUrl(location), "DELETE");
}

export async function emptyFolder(location: FolderLocation) {
  await apiFetch(folderUrl(location, "/empty"), "POST");
}

export async function listMessages(
  { mailboxId, folder, search, filter, group }: MessageListQuery,
  skip: number,
) {
  const query = new URLSearchParams({ folder, search, filter, group: String(group) });
  if (skip > 0) {
    query.set("skip", String(skip));
  }
  const response = await apiFetch(`/api/my-mailboxes/${mailboxId}/messages?${query.toString()}`);
  return messagePageSchema.parse(await response.json());
}

export async function searchMessages(
  { mailboxId, search, filter }: MessageSearchQuery,
  skip: number,
) {
  const query = new URLSearchParams({ search, filter, skip: String(skip) });
  const response = await apiFetch(`/api/my-mailboxes/${mailboxId}/search?${query.toString()}`);
  return searchPageSchema.parse(await response.json());
}

export async function readMessage(location: MessageLocation) {
  const response = await apiFetch(messageUrl(location));
  return messageSchema.parse(await response.json());
}

export async function readConversation(location: MessageLocation) {
  const response = await apiFetch(messageUrl(location, "/conversation"));
  return z.array(conversationMessageSchema).parse(await response.json());
}

export async function unsubscribe(location: MessageLocation) {
  await apiFetch(messageUrl(location, "/unsubscribe"), "POST");
}

function actionUrl({ mailboxId, folder }: FolderLocation, action = "") {
  const query = new URLSearchParams({ folder });
  return `/api/my-mailboxes/${mailboxId}/messages${action}?${query.toString()}`;
}

export async function changeFlags(
  location: FolderLocation,
  uids: number[],
  flags: ChangeFlagsInput,
) {
  await apiFetch(actionUrl(location), "PATCH", { uids, ...flags });
}

export async function moveMessages(location: FolderLocation, uids: number[], target: MoveTarget) {
  const response = await apiFetch(actionUrl(location, "/move"), "POST", { uids, target });
  return movedMessagesSchema.parse(await response.json());
}

export async function deleteForever(location: FolderLocation, uids: number[]) {
  await apiFetch(actionUrl(location, "/delete-forever"), "POST", { uids });
}
