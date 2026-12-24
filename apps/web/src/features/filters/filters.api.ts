import { mailFiltersSchema, type SaveMailFiltersInput } from "@hamptermail/shared";
import { ApiError, apiFetch } from "../../lib/api.js";

export async function getFilters(mailboxId: string) {
  const response = await apiFetch(`/api/my-mailboxes/${mailboxId}/filters`);
  return mailFiltersSchema.parse(await response.json());
}

export async function saveFilters(mailboxId: string, input: SaveMailFiltersInput) {
  const response = await apiFetch(`/api/my-mailboxes/${mailboxId}/filters`, "PUT", input);
  return mailFiltersSchema.parse(await response.json());
}

const problems: Partial<Record<string, string>> = {
  UNREACHABLE:
    "Could not reach the filters of the mail server. They need ENABLE_MANAGESIEVE=1 on docker-mailserver and an open port, usually 4190. An admin can change the port under Settings, Domains.",
  WRONG_PASSWORD:
    "The mail server refused the saved password. An admin can enter it again under Settings, Mailboxes.",
  UNTRUSTED_CERTIFICATE: "The certificate of the mail server isn't trusted.",
  CHANGED: "Someone else changed this in the meantime. Reload the page and try again.",
  TWO_AUTO_REPLIES:
    "The filters from another app already send an out of office reply. Turn those off first.",
};

export function filterErrorText(error: unknown) {
  if (!(error instanceof ApiError)) {
    return "That didn't work. Check your connection.";
  }
  if (error.code === "REFUSED") {
    return `The mail server refused this: ${error.message}`;
  }
  return problems[error.code ?? ""] ?? "That didn't work. Try again.";
}
