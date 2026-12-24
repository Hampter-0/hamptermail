import { jsonb, pgTable, uuid } from "drizzle-orm/pg-core";
import { user } from "./auth.js";
import { timestamps } from "./columns.js";

// Only holds what someone changed, so everyone else follows the defaults.
export const userPreference = pgTable("user_preference", {
  userId: uuid()
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  values: jsonb().$type<Record<string, unknown>>().notNull(),
  ...timestamps(),
});
