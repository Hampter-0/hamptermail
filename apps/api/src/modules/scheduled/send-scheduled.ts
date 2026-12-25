import type { ScheduleProblem } from "@hamptermail/shared";
import type { Logger } from "../../config/logger.js";
import type { AfterSending } from "../compose/after-sending.js";
import { SendError } from "../compose/send-error.js";
import type { SendRaw } from "../compose/smtp-sender.js";
import type { MailAccount } from "../mail/imap-pool.js";
import type { MailAccounts } from "../mail/mail-accounts.js";
import type { MailStore } from "../mail/mail-store.js";
import { MailboxUnavailableError } from "../mail/mailbox-unavailable-error.js";
import { NoPermissionError } from "../mail/no-permission-error.js";
import { draftToSend } from "./draft-to-send.js";
import { problemNote } from "./problem-note.js";
import type { ScheduledRepository, ScheduledRow } from "./scheduled.repository.js";

interface SendScheduledDeps {
  repository: ScheduledRepository;
  accounts: MailAccounts;
  store: Pick<MailStore, "readDraft" | "saveMessage">;
  sendRaw: SendRaw;
  afterSending: AfterSending;
  logger: Logger;
}

const TRY_AGAIN_MS = 5 * 60_000;
const GIVE_UP_MS = 24 * 60 * 60_000;

function subjectOf(raw: Buffer) {
  const headers = raw
    .subarray(0, raw.indexOf("\r\n\r\n"))
    .toString()
    .replace(/\r\n[ \t]+/g, " ");
  return /^subject: (.*)$/im.exec(headers)?.[1] ?? "";
}

function problemOf(error: unknown): ScheduleProblem {
  if (error instanceof NoPermissionError) {
    return "NOT_ALLOWED";
  }
  if (error instanceof MailboxUnavailableError && error.reason === "WRONG_PASSWORD") {
    return "WRONG_PASSWORD";
  }
  if (error instanceof MailboxUnavailableError) {
    return "UNREACHABLE";
  }
  if (error instanceof SendError) {
    return "REFUSED";
  }
  // Could be anything, also something after it left.
  return "UNKNOWN";
}

// Sends one draft whose time has come.
export function createSendScheduled(deps: SendScheduledDeps) {
  const { repository, accounts, store, sendRaw, afterSending, logger } = deps;

  async function send(row: ScheduledRow, account: MailAccount) {
    const draft = await store.readDraft(account, row.draftUid);
    if (draft?.messageId !== row.messageId) {
      // Someone deleted it, or sent it by hand.
      return;
    }
    const { delivery, copy } = draftToSend(draft.raw, new Date());
    const addresses = new Set(draft.recipients.map(({ address }) => address));
    const rejected = await sendRaw(account, [...addresses], delivery);
    const { recipients, original } = draft;
    await afterSending(account, { copy, recipients, rejected, draftUid: row.draftUid, original });
  }

  async function tell(row: ScheduledRow, problem: ScheduleProblem) {
    try {
      const account = await accounts.find(row);
      const draft = account && (await store.readDraft(account, row.draftUid));
      if (draft) {
        const note = await problemNote(account, subjectOf(draft.raw), problem);
        await store.saveMessage(account, "inbox", note, []);
      }
    } catch (error) {
      // The draft itself says it too.
      logger.warn({ err: error }, "Could not tell about a scheduled message");
    }
  }

  async function giveUp(row: ScheduledRow, problem: ScheduleProblem) {
    await repository.fail(row.id, problem);
    await tell(row, problem);
  }

  return {
    giveUp,
    send: async (row: ScheduledRow) => {
      try {
        const account = await accounts.find(row, "canSend");
        if (account) {
          await send(row, account);
        }
        await repository.finish(row.id);
      } catch (error) {
        const problem = problemOf(error);
        logger.warn({ err: error, problem }, "Could not send a scheduled message");
        const isTooLate = Date.now() - row.sendAt.getTime() > GIVE_UP_MS;
        if (problem === "UNREACHABLE" && !isTooLate) {
          await repository.tryAgainAt(row.id, new Date(Date.now() + TRY_AGAIN_MS));
          return;
        }
        await giveUp(row, problem);
      }
    },
  };
}

export type SendScheduled = ReturnType<typeof createSendScheduled>;
