import {
  and,
  asc,
  contact,
  desc,
  eq,
  ilike,
  or,
  rememberedAddress,
  sql,
  type Database,
} from "@hamptermail/db";
import type { MailAddress } from "@hamptermail/shared";

export interface SuggestionsRepository {
  findContacts: (mailboxId: string, userId: string, search: string) => Promise<MailAddress[]>;
  findRemembered: (mailboxId: string, search: string) => Promise<MailAddress[]>;
  remember: (mailboxId: string, people: MailAddress[]) => Promise<void>;
  forget: (mailboxId: string, address: string) => Promise<void>;
}

export const MAX_SUGGESTIONS = 8;

// % and _ mean something in a search, but not when someone types them.
function containing(search: string) {
  return `%${search.replace(/[\\%_]/g, "\\$&")}%`;
}

export function createSuggestionsRepository(db: Database): SuggestionsRepository {
  return {
    findContacts: (mailboxId, userId, search) =>
      db
        .select({ name: contact.name, address: contact.address })
        .from(contact)
        .where(
          and(
            or(eq(contact.userId, userId), eq(contact.mailboxId, mailboxId)),
            or(ilike(contact.name, containing(search)), ilike(contact.address, containing(search))),
          ),
        )
        .orderBy(asc(contact.name))
        .limit(MAX_SUGGESTIONS),
    findRemembered: (mailboxId, search) =>
      db
        .select({ name: rememberedAddress.name, address: rememberedAddress.address })
        .from(rememberedAddress)
        .where(
          and(
            eq(rememberedAddress.mailboxId, mailboxId),
            or(
              ilike(rememberedAddress.name, containing(search)),
              ilike(rememberedAddress.address, containing(search)),
            ),
          ),
        )
        .orderBy(desc(rememberedAddress.timesUsed), desc(rememberedAddress.lastUsedAt))
        .limit(MAX_SUGGESTIONS),
    remember: async (mailboxId, people) => {
      // Lower case and once each, because one insert can't update the same row twice.
      const names = new Map<string, string>();
      for (const { name, address } of people) {
        const key = address.toLowerCase();
        names.set(key, name || (names.get(key) ?? ""));
      }
      if (names.size === 0) {
        return;
      }
      await db
        .insert(rememberedAddress)
        .values([...names].map(([address, name]) => ({ mailboxId, address, name })))
        .onConflictDoUpdate({
          target: [rememberedAddress.mailboxId, rememberedAddress.address],
          set: {
            name: sql`coalesce(nullif(excluded.name, ''), ${rememberedAddress.name})`,
            timesUsed: sql`${rememberedAddress.timesUsed} + 1`,
            lastUsedAt: new Date(),
          },
        });
    },
    forget: async (mailboxId, address) => {
      await db
        .delete(rememberedAddress)
        .where(
          and(eq(rememberedAddress.mailboxId, mailboxId), eq(rememberedAddress.address, address)),
        );
    },
  };
}
