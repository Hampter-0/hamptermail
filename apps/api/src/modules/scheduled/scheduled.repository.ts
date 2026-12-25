import {
  and,
  asc,
  eq,
  isNotNull,
  isNull,
  lte,
  scheduledMessage,
  type Database,
} from "@hamptermail/db";
import type { ScheduleProblem } from "@hamptermail/shared";

export type ScheduledRow = typeof scheduledMessage.$inferSelect;

export interface NewSchedule {
  mailboxId: string;
  userId: string;
  draftUid: number;
  messageId: string;
  sendAt: Date;
}

export interface ScheduledRepository {
  list: (mailboxId: string) => Promise<ScheduledRow[]>;
  // Replaces an earlier choice for the same draft.
  save: (schedule: NewSchedule) => Promise<void>;
  // False when it wasn't scheduled, or is going out right now.
  remove: (mailboxId: string, draftUid: number) => Promise<boolean>;
  // Everything whose time has come. Nobody else gets these again.
  startDue: (now: Date) => Promise<ScheduledRow[]>;
  // Those that started and never ended, because the server stopped.
  findInterrupted: () => Promise<ScheduledRow[]>;
  finish: (id: string) => Promise<void>;
  tryAgainAt: (id: string, time: Date) => Promise<void>;
  fail: (id: string, problem: ScheduleProblem) => Promise<void>;
}

export function createScheduledRepository(db: Database): ScheduledRepository {
  const waiting = and(isNull(scheduledMessage.startedAt), isNull(scheduledMessage.problem));

  return {
    list: (mailboxId) =>
      db
        .select()
        .from(scheduledMessage)
        .where(eq(scheduledMessage.mailboxId, mailboxId))
        .orderBy(asc(scheduledMessage.sendAt)),
    save: async (schedule) => {
      const values = { ...schedule, nextTryAt: schedule.sendAt, startedAt: null, problem: null };
      await db
        .insert(scheduledMessage)
        .values(values)
        .onConflictDoUpdate({
          target: [scheduledMessage.mailboxId, scheduledMessage.draftUid],
          set: values,
        });
    },
    remove: async (mailboxId, draftUid) => {
      const removed = await db
        .delete(scheduledMessage)
        .where(
          and(
            eq(scheduledMessage.mailboxId, mailboxId),
            eq(scheduledMessage.draftUid, draftUid),
            isNull(scheduledMessage.startedAt),
          ),
        )
        .returning({ id: scheduledMessage.id });
      return removed.length > 0;
    },
    startDue: (now) =>
      db
        .update(scheduledMessage)
        .set({ startedAt: now })
        .where(and(waiting, lte(scheduledMessage.nextTryAt, now)))
        .returning(),
    findInterrupted: () =>
      db
        .select()
        .from(scheduledMessage)
        .where(and(isNotNull(scheduledMessage.startedAt), isNull(scheduledMessage.problem))),
    finish: async (id) => {
      await db.delete(scheduledMessage).where(eq(scheduledMessage.id, id));
    },
    tryAgainAt: async (id, time) => {
      await db
        .update(scheduledMessage)
        .set({ startedAt: null, nextTryAt: time })
        .where(eq(scheduledMessage.id, id));
    },
    fail: async (id, problem) => {
      await db
        .update(scheduledMessage)
        .set({ startedAt: null, problem })
        .where(eq(scheduledMessage.id, id));
    },
  };
}
