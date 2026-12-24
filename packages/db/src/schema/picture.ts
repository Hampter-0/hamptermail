import { pgTable, text, uuid } from "drizzle-orm/pg-core";
import { user } from "./auth.js";
import { timestamps } from "./columns.js";

export const userPicture = pgTable("user_picture", {
  userId: uuid()
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  type: text().notNull(),
  // Base64; they're only a few kilobytes.
  data: text().notNull(),
  ...timestamps(),
});
