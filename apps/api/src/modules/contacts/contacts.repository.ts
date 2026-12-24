import {
  and,
  asc,
  contact,
  eq,
  isNotNull,
  isNull,
  mailboxAccess,
  or,
  type Database,
} from "@hamptermail/db";
import type {
  AddContactInput,
  Contact,
  ImportContactsInput,
  UpdateContactInput,
} from "@hamptermail/shared";

export interface ContactOwner {
  mailboxId: string | null;
  userId: string | null;
}

export interface ContactsRepository {
  // Their own, and those of the mailboxes they can use.
  listForUser: (userId: string) => Promise<Contact[]>;
  findOwner: (id: string) => Promise<ContactOwner | undefined>;
  // The contact with this address in the same address book.
  findByAddress: (owner: ContactOwner, address: string) => Promise<{ id: string } | undefined>;
  // Returns false when the address is already there.
  add: (input: AddContactInput, userId: string) => Promise<boolean>;
  // Leaves out addresses that are already there, and says how many it added.
  addAll: (input: ImportContactsInput, userId: string) => Promise<number>;
  update: (id: string, input: UpdateContactInput) => Promise<void>;
  remove: (id: string) => Promise<void>;
}

function inBookOf({ mailboxId, userId }: ContactOwner) {
  if (mailboxId) {
    return eq(contact.mailboxId, mailboxId);
  }
  return eq(contact.userId, userId ?? "");
}

function ownerOf(mailboxId: string | null, userId: string): ContactOwner {
  if (mailboxId) {
    return { mailboxId, userId: null };
  }
  return { mailboxId: null, userId };
}

export function createContactsRepository(db: Database): ContactsRepository {
  return {
    listForUser: async (userId) => {
      const rows = await db
        .select({ contact, canSend: mailboxAccess.canSend })
        .from(contact)
        .leftJoin(
          mailboxAccess,
          and(eq(mailboxAccess.mailboxId, contact.mailboxId), eq(mailboxAccess.userId, userId)),
        )
        .where(
          or(
            eq(contact.userId, userId),
            and(isNull(contact.userId), isNotNull(mailboxAccess.userId)),
          ),
        )
        .orderBy(asc(contact.name), asc(contact.address));
      return rows.map(({ contact: { id, name, address, mailboxId }, canSend }) => ({
        id,
        name,
        address,
        mailboxId,
        canEdit: canSend ?? true,
      }));
    },
    findOwner: async (id) => {
      const [found] = await db
        .select({ mailboxId: contact.mailboxId, userId: contact.userId })
        .from(contact)
        .where(eq(contact.id, id));
      return found;
    },
    findByAddress: async (owner, address) => {
      const [found] = await db
        .select({ id: contact.id })
        .from(contact)
        .where(and(inBookOf(owner), eq(contact.address, address)));
      return found;
    },
    add: async ({ mailboxId, name, address }, userId) => {
      const added = await db
        .insert(contact)
        .values({ ...ownerOf(mailboxId, userId), name, address })
        .onConflictDoNothing()
        .returning({ id: contact.id });
      return added.length > 0;
    },
    addAll: async ({ mailboxId, contacts }, userId) => {
      const owner = ownerOf(mailboxId, userId);
      const added = await db
        .insert(contact)
        .values(contacts.map(({ name, address }) => ({ ...owner, name, address })))
        .onConflictDoNothing()
        .returning({ id: contact.id });
      return added.length;
    },
    update: async (id, { name, address }) => {
      await db.update(contact).set({ name, address }).where(eq(contact.id, id));
    },
    remove: async (id) => {
      await db.delete(contact).where(eq(contact.id, id));
    },
  };
}
