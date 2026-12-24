import { asc, count, eq, mailbox, mailDomain, type Database } from "@hamptermail/db";
import type { Domain, SaveDomainInput } from "@hamptermail/shared";

export interface DomainsRepository {
  list: () => Promise<Domain[]>;
  findByName: (name: string) => Promise<(SaveDomainInput & { id: string }) | undefined>;
  // Returns false when the domain is already there.
  add: (input: SaveDomainInput) => Promise<boolean>;
  updateServer: (id: string, input: Omit<SaveDomainInput, "name">) => Promise<boolean>;
  countMailboxes: (id: string) => Promise<number>;
  remove: (id: string) => Promise<boolean>;
}

export function createDomainsRepository(db: Database): DomainsRepository {
  return {
    list: () =>
      db
        .select({
          id: mailDomain.id,
          name: mailDomain.name,
          host: mailDomain.host,
          imapPort: mailDomain.imapPort,
          smtpPort: mailDomain.smtpPort,
          sievePort: mailDomain.sievePort,
          verifyCertificate: mailDomain.verifyCertificate,
          mailboxCount: count(mailbox.id),
        })
        .from(mailDomain)
        .leftJoin(mailbox, eq(mailbox.domainId, mailDomain.id))
        .groupBy(mailDomain.id)
        .orderBy(asc(mailDomain.name)),
    findByName: async (name) => {
      const [found] = await db.select().from(mailDomain).where(eq(mailDomain.name, name));
      return found;
    },
    add: async (input) => {
      const added = await db
        .insert(mailDomain)
        .values(input)
        .onConflictDoNothing()
        .returning({ id: mailDomain.id });
      return added.length > 0;
    },
    updateServer: async (id, { host, imapPort, smtpPort, sievePort, verifyCertificate }) => {
      const updated = await db
        .update(mailDomain)
        .set({ host, imapPort, smtpPort, sievePort, verifyCertificate })
        .where(eq(mailDomain.id, id))
        .returning({ id: mailDomain.id });
      return updated.length > 0;
    },
    countMailboxes: async (id) => {
      const [row] = await db
        .select({ total: count() })
        .from(mailbox)
        .where(eq(mailbox.domainId, id));
      return row?.total ?? 0;
    },
    remove: async (id) => {
      const removed = await db
        .delete(mailDomain)
        .where(eq(mailDomain.id, id))
        .returning({ id: mailDomain.id });
      return removed.length > 0;
    },
  };
}
