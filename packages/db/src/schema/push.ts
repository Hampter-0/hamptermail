import { index, jsonb, pgTable, text, uuid } from "drizzle-orm/pg-core";
import { user } from "./auth.js";
import { timestamps } from "./columns.js";

// A phone that wants a sign when there is new mail.
export const pushDevice = pgTable(
  "push_device",
  {
    // The address of the app on this phone. Google makes it.
    token: text().primaryKey(),
    userId: uuid()
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    // Mailboxes this phone doesn't want to hear about.
    muted: jsonb().$type<string[]>().notNull(),
    ...timestamps(),
  },
  (table) => [index().on(table.userId)],
);
