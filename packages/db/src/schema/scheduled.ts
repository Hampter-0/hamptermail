import { index, integer, pgTable, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";
import { user } from "./auth.js";
import { id, timestamps } from "./columns.js";
import { mailbox } from "./mail.js";

// When a draft should go out. The message itself stays in the drafts on the mail server.
export const scheduledMessage = pgTable(
  "scheduled_message",
  {
    id: id(),
    mailboxId: uuid()
      .notNull()
      .references(() => mailbox.id, { onDelete: "cascade" }),
    // Whose right to send counts.
    userId: uuid()
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    draftUid: integer().notNull(),
    // Numbers can start over on a mail server, so this tells if it's still the same draft.
    messageId: text().notNull(),
    sendAt: timestamp({ withTimezone: true }).notNull(),
    // Later than sendAt when the mail server was away.
    nextTryAt: timestamp({ withTimezone: true }).notNull(),
    // Set just before it goes out, so a crash can never send it twice.
    startedAt: timestamp({ withTimezone: true }),
    // Why it wasn't sent. It stays, so you can see it on the draft.
    problem: text(),
    ...timestamps(),
  },
  (table) => [unique().on(table.mailboxId, table.draftUid), index().on(table.nextTryAt)],
);
