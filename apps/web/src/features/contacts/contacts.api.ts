import {
  contactSchema,
  importedContactsSchema,
  suggestionSchema,
  type AddContactInput,
  type ImportContactsInput,
  type UpdateContactInput,
} from "@hamptermail/shared";
import { z } from "zod";
import { ApiError, apiFetch } from "../../lib/api.js";

export async function listContacts() {
  const response = await apiFetch("/api/contacts");
  return z.array(contactSchema).parse(await response.json());
}

export async function addContact(input: AddContactInput) {
  await apiFetch("/api/contacts", "POST", input);
}

export async function importContacts(input: ImportContactsInput) {
  const response = await apiFetch("/api/contacts/import", "POST", input);
  return importedContactsSchema.parse(await response.json());
}

export async function updateContact(id: string, input: UpdateContactInput) {
  await apiFetch(`/api/contacts/${id}`, "PUT", input);
}

export async function removeContact(id: string) {
  await apiFetch(`/api/contacts/${id}`, "DELETE");
}

export async function findSuggestions(mailboxId: string, search: string) {
  const query = new URLSearchParams({ search }).toString();
  const response = await apiFetch(`/api/my-mailboxes/${mailboxId}/suggestions?${query}`);
  return z.array(suggestionSchema).parse(await response.json());
}

export async function forgetAddress(mailboxId: string, address: string) {
  const path = encodeURIComponent(address);
  await apiFetch(`/api/my-mailboxes/${mailboxId}/suggestions/${path}`, "DELETE");
}

export function contactErrorText(error: unknown) {
  if (error instanceof ApiError && error.status === 409) {
    return "There is already a contact with this address.";
  }
  return "Could not save the contact. Try again.";
}
