import type { InvitationAnswer } from "@hamptermail/shared";
import { apiFetch } from "../../lib/api.js";
import { messageUrl, type MessageLocation } from "../mail/mail.api.js";

export async function answerInvitation(location: MessageLocation, answer: InvitationAnswer) {
  await apiFetch(messageUrl(location, "/invitation"), "POST", { answer });
}
