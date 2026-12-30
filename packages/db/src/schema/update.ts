import { pgTable, text, uuid } from "drizzle-orm/pg-core";
import { user } from "./auth.js";
import { timestamps } from "./columns.js";

// The last version each admin got an email about, so nobody hears about it twice.
export const updateMail = pgTable("update_mail", {
  userId: uuid()
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  version: text().notNull(),
  ...timestamps(),
});
