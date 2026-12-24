import { sql } from "drizzle-orm";
import {
  check,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { user } from "./auth.js";
import { id, timestamps } from "./columns.js";
import { mailbox } from "./mail.js";

// Belongs to a mailbox, for everyone who uses it, or to one user, for all their mailboxes.
export const contact = pgTable(
  "contact",
  {
    id: id(),
    mailboxId: uuid().references(() => mailbox.id, { onDelete: "cascade" }),
    userId: uuid().references(() => user.id, { onDelete: "cascade" }),
    name: text().notNull(),
    // Always lower case, so one person can't be in there twice.
    address: text().notNull(),
    ...timestamps(),
  },
  (table) => [
    unique().on(table.mailboxId, table.address),
    unique().on(table.userId, table.address),
    check("contact_one_owner", sql`num_nonnulls(${table.mailboxId}, ${table.userId}) = 1`),
  ],
);

// Everyone a mailbox ever wrote to, for completing addresses.
export const rememberedAddress = pgTable(
  "remembered_address",
  {
    mailboxId: uuid()
      .notNull()
      .references(() => mailbox.id, { onDelete: "cascade" }),
    address: text().notNull(),
    name: text().notNull(),
    timesUsed: integer().notNull().default(1),
    lastUsedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.mailboxId, table.address] })],
);
