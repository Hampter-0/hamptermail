import { boolean, index, integer, pgTable, primaryKey, text, uuid } from "drizzle-orm/pg-core";
import { user } from "./auth.js";
import { id, timestamps } from "./columns.js";

export const mailDomain = pgTable("mail_domain", {
  id: id(),
  name: text().notNull().unique(),
  // The docker-mailserver that handles this domain.
  host: text().notNull(),
  imapPort: integer().notNull(),
  smtpPort: integer().notNull(),
  // ManageSieve, for filters and out of office.
  sievePort: integer().notNull().default(4190),
  verifyCertificate: boolean().notNull().default(true),
  ...timestamps(),
});

export const mailbox = pgTable(
  "mailbox",
  {
    id: id(),
    domainId: uuid()
      .notNull()
      .references(() => mailDomain.id, { onDelete: "restrict" }),
    address: text().notNull().unique(),
    displayName: text().notNull(),
    // Encrypted with a key made from AUTH_SECRET; IMAP and SMTP need the real password.
    encryptedPassword: text().notNull(),
    // HTML, with variables such as {{user.name}}.
    signature: text().notNull().default(""),
    ...timestamps(),
  },
  (table) => [index().on(table.domainId)],
);

// Having a row here means you can read the mailbox; the columns add to that.
export const mailboxAccess = pgTable(
  "mailbox_access",
  {
    mailboxId: uuid()
      .notNull()
      .references(() => mailbox.id, { onDelete: "cascade" }),
    userId: uuid()
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    canSend: boolean().notNull().default(false),
    canDelete: boolean().notNull().default(false),
    canManageFolders: boolean().notNull().default(false),
    canManageSettings: boolean().notNull().default(false),
  },
  (table) => [primaryKey({ columns: [table.mailboxId, table.userId] }), index().on(table.userId)],
);
