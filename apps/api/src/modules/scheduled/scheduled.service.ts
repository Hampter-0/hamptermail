import type { ScheduledMessage } from "@hamptermail/shared";
import { scheduleProblemSchema } from "@hamptermail/shared";
import type { MailAccounts, MailReader } from "../mail/mail-accounts.js";
import type { MailStore } from "../mail/mail-store.js";
import type { ScheduledRepository } from "./scheduled.repository.js";

export type ScheduleResult = "scheduled" | "missing" | "no-recipients";

export interface ScheduledService {
  // Undefined when this user can't see the mailbox.
  list: (reader: MailReader) => Promise<ScheduledMessage[] | undefined>;
  schedule: (reader: MailReader, draftUid: number, sendAt: Date) => Promise<ScheduleResult>;
  // The draft stays. False when there was nothing to cancel.
  cancel: (reader: MailReader, draftUid: number) => Promise<boolean>;
}

interface ScheduledDeps {
  repository: ScheduledRepository;
  accounts: MailAccounts;
  store: Pick<MailStore, "readDraft">;
}

export function createScheduledService({
  repository,
  accounts,
  store,
}: ScheduledDeps): ScheduledService {
  return {
    list: async (reader) => {
      if (!(await accounts.find(reader))) {
        return undefined;
      }
      const rows = await repository.list(reader.mailboxId);
      return rows.map(({ draftUid, sendAt, problem }) => ({
        draftUid,
        sendAt: sendAt.toISOString(),
        problem: scheduleProblemSchema.nullable().catch("UNKNOWN").parse(problem),
      }));
    },
    schedule: async (reader, draftUid, sendAt) => {
      const account = await accounts.find(reader, "canSend");
      const draft = account && (await store.readDraft(account, draftUid));
      if (!draft) {
        return "missing";
      }
      if (draft.recipients.length === 0) {
        return "no-recipients";
      }
      await repository.save({ ...reader, draftUid, messageId: draft.messageId, sendAt });
      return "scheduled";
    },
    cancel: async (reader, draftUid) => {
      if (!(await accounts.find(reader, "canSend"))) {
        return false;
      }
      return repository.remove(reader.mailboxId, draftUid);
    },
  };
}
