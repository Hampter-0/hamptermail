import type { InvitationAnswer } from "@hamptermail/shared";
import type { Logger } from "../../config/logger.js";
import type { ComposeService } from "../compose/compose.service.js";
import { escapeHtml } from "../email/templates/escape.js";
import type { MailAccounts, MailReader } from "../mail/mail-accounts.js";
import type { MailStore } from "../mail/mail-store.js";
import { buildAnswer } from "./build-answer.js";
import { findEvent } from "./calendar-event.js";
import { readInvitation } from "./read-invitation.js";

export interface InvitationsService {
  // False when there is nothing to answer.
  answer: (
    reader: MailReader,
    folder: string,
    uid: number,
    answer: InvitationAnswer,
  ) => Promise<boolean>;
}

interface InvitationsDeps {
  accounts: MailAccounts;
  store: Pick<MailStore, "readMessage" | "markAnswered">;
  compose: Pick<ComposeService, "send">;
  logger: Logger;
}

const WORDS: Record<InvitationAnswer, { subject: string; text: string }> = {
  accepted: { subject: "Accepted", text: "will be there" },
  tentative: { subject: "Maybe", text: "might be there" },
  declined: { subject: "Declined", text: "can't be there" },
};

export function createInvitationsService({
  accounts,
  store,
  compose,
  logger,
}: InvitationsDeps): InvitationsService {
  return {
    answer: async (reader, folder, uid, answer) => {
      const account = await accounts.find(reader, "canSend");
      const message = account && (await store.readMessage(account, folder, uid));
      // Answering a fake only tells them that someone reads this mailbox.
      if (!account || !message?.invitation || message.warnings.length > 0) {
        return false;
      }
      const attendee = { name: account.displayName, address: account.credentials.address };
      const invitation = readInvitation(message.invitation, attendee.address);
      const event = findEvent(message.invitation.source);
      if (!event || !invitation?.canAnswer || !invitation.organizer) {
        return false;
      }

      const { subject, text } = WORDS[answer];
      const { messageId, references } = message.thread;
      await compose.send(
        reader,
        {
          to: [invitation.organizer],
          cc: [],
          bcc: [],
          subject: `${subject}: ${invitation.title}`,
          html: `<p>${escapeHtml(`${attendee.name || attendee.address} ${text}.`)}</p>`,
          uploadIds: [],
          inReplyTo: messageId,
          references: [...references, messageId].filter((id) => id !== null),
          original: null,
          draftUid: null,
        },
        buildAnswer(event, answer, attendee),
      );
      try {
        await store.markAnswered(account, folder, uid, answer);
      } catch (error) {
        // The answer is already out, so this must not look like it wasn't.
        logger.warn({ err: error }, "Answered an invitation, but could not mark it");
      }
      return true;
    },
  };
}
