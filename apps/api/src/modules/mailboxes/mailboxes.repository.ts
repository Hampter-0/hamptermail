import { and, asc, eq, mailbox, mailboxAccess, mailDomain, type Database } from "@hamptermail/db";
import type { Mailbox, MailboxAccess, MailboxRights, MyMailbox } from "@hamptermail/shared";
import type { MailServer } from "./check-mail-login.js";
import { replaceAccess } from "./replace-access.js";

interface NewMailbox {
  domainId: string;
  address: string;
  displayName: string;
  encryptedPassword: string;
}

export interface ReadableMailbox extends MailboxRights {
  id: string;
  address: string;
  displayName: string;
  encryptedPassword: string;
  server: MailServer;
}

export interface MailboxesRepository {
  list: () => Promise<Mailbox[]>;
  listForUser: (userId: string) => Promise<MyMailbox[]>;
  find: (id: string) => Promise<{ address: string; server: MailServer } | undefined>;
  // Undefined when the mailbox isn't there, or isn't shared with this user.
  findReadable: (id: string, userId: string) => Promise<ReadableMailbox | undefined>;
  // Undefined when the mailbox isn't shared with this user.
  findRights: (id: string, userId: string) => Promise<MailboxRights | undefined>;
  // Returns false when the address is already linked.
  add: (input: NewMailbox, access: MailboxAccess[]) => Promise<boolean>;
  update: (
    id: string,
    input: { displayName: string; encryptedPassword?: string },
  ) => Promise<boolean>;
  setSignature: (id: string, signature: string) => Promise<void>;
  setAccess: (id: string, access: MailboxAccess[]) => Promise<void>;
  remove: (id: string) => Promise<boolean>;
}

export function createMailboxesRepository(db: Database): MailboxesRepository {
  return {
    list: async () => {
      const mailboxes = await db
        .select({ id: mailbox.id, address: mailbox.address, displayName: mailbox.displayName })
        .from(mailbox)
        .orderBy(asc(mailbox.address));
      const access = await db.select().from(mailboxAccess);
      return mailboxes.map((item) => ({
        ...item,
        access: access.filter((row) => row.mailboxId === item.id),
      }));
    },
    listForUser: async (userId) => {
      const rows = await db
        .select({ mailbox, rights: mailboxAccess })
        .from(mailboxAccess)
        .innerJoin(mailbox, eq(mailbox.id, mailboxAccess.mailboxId))
        .where(eq(mailboxAccess.userId, userId))
        .orderBy(asc(mailbox.address));
      return rows.map(({ mailbox: { id, address, displayName, signature }, rights }) => ({
        id,
        address,
        displayName,
        signature,
        rights: {
          canSend: rights.canSend,
          canDelete: rights.canDelete,
          canManageFolders: rights.canManageFolders,
          canManageSettings: rights.canManageSettings,
        },
      }));
    },
    find: async (id) => {
      const [found] = await db
        .select({ address: mailbox.address, server: mailDomain })
        .from(mailbox)
        .innerJoin(mailDomain, eq(mailDomain.id, mailbox.domainId))
        .where(eq(mailbox.id, id));
      return found;
    },
    findReadable: async (id, userId) => {
      const [found] = await db
        .select({
          id: mailbox.id,
          address: mailbox.address,
          displayName: mailbox.displayName,
          encryptedPassword: mailbox.encryptedPassword,
          server: mailDomain,
          canDelete: mailboxAccess.canDelete,
          canSend: mailboxAccess.canSend,
          canManageFolders: mailboxAccess.canManageFolders,
          canManageSettings: mailboxAccess.canManageSettings,
        })
        .from(mailboxAccess)
        .innerJoin(mailbox, eq(mailbox.id, mailboxAccess.mailboxId))
        .innerJoin(mailDomain, eq(mailDomain.id, mailbox.domainId))
        .where(and(eq(mailboxAccess.mailboxId, id), eq(mailboxAccess.userId, userId)));
      return found;
    },
    findRights: async (id, userId) => {
      const [found] = await db
        .select()
        .from(mailboxAccess)
        .where(and(eq(mailboxAccess.mailboxId, id), eq(mailboxAccess.userId, userId)));
      return found;
    },
    add: (input, access) =>
      db.transaction(async (tx) => {
        const [added] = await tx
          .insert(mailbox)
          .values(input)
          .onConflictDoNothing()
          .returning({ id: mailbox.id });
        if (!added) {
          return false;
        }
        await replaceAccess(tx, added.id, access);
        return true;
      }),
    update: async (id, input) => {
      const updated = await db
        .update(mailbox)
        .set(input)
        .where(eq(mailbox.id, id))
        .returning({ id: mailbox.id });
      return updated.length > 0;
    },
    setSignature: async (id, signature) => {
      await db.update(mailbox).set({ signature }).where(eq(mailbox.id, id));
    },
    setAccess: (id, access) => db.transaction((tx) => replaceAccess(tx, id, access)),
    remove: async (id) => {
      const removed = await db
        .delete(mailbox)
        .where(eq(mailbox.id, id))
        .returning({ id: mailbox.id });
      return removed.length > 0;
    },
  };
}
