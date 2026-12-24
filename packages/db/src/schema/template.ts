import { sql } from "drizzle-orm";
import { check, index, pgTable, text, uuid } from "drizzle-orm/pg-core";
import { user } from "./auth.js";
import { id, timestamps } from "./columns.js";
import { mailbox } from "./mail.js";

// Belongs to a mailbox, for everyone who uses it, or to one user, for all their mailboxes.
export const template = pgTable(
  "template",
  {
    id: id(),
    mailboxId: uuid().references(() => mailbox.id, { onDelete: "cascade" }),
    userId: uuid().references(() => user.id, { onDelete: "cascade" }),
    name: text().notNull(),
    html: text().notNull(),
    ...timestamps(),
  },
  (table) => [
    index().on(table.mailboxId),
    index().on(table.userId),
    check("template_one_owner", sql`num_nonnulls(${table.mailboxId}, ${table.userId}) = 1`),
  ],
);
