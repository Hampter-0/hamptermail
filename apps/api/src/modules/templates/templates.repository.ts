import {
  and,
  asc,
  eq,
  isNull,
  mailboxAccess,
  or,
  isNotNull,
  template,
  type Database,
} from "@hamptermail/db";
import type { AddTemplateInput, Template, UpdateTemplateInput } from "@hamptermail/shared";

interface TemplateOwner {
  mailboxId: string | null;
  userId: string | null;
}

export interface TemplatesRepository {
  // Their own, and those of the mailboxes they can use.
  listForUser: (userId: string) => Promise<Template[]>;
  findOwner: (id: string) => Promise<TemplateOwner | undefined>;
  add: (input: AddTemplateInput, userId: string) => Promise<void>;
  update: (id: string, input: UpdateTemplateInput) => Promise<void>;
  remove: (id: string) => Promise<void>;
}

export function createTemplatesRepository(db: Database): TemplatesRepository {
  return {
    listForUser: async (userId) => {
      const rows = await db
        .select({ template, canManage: mailboxAccess.canManageSettings })
        .from(template)
        .leftJoin(
          mailboxAccess,
          and(eq(mailboxAccess.mailboxId, template.mailboxId), eq(mailboxAccess.userId, userId)),
        )
        .where(
          or(
            eq(template.userId, userId),
            and(isNull(template.userId), isNotNull(mailboxAccess.userId)),
          ),
        )
        .orderBy(asc(template.name));
      return rows.map(({ template: { id, name, html, mailboxId }, canManage }) => ({
        id,
        name,
        html,
        mailboxId,
        canEdit: canManage ?? true,
      }));
    },
    findOwner: async (id) => {
      const [found] = await db
        .select({ mailboxId: template.mailboxId, userId: template.userId })
        .from(template)
        .where(eq(template.id, id));
      return found;
    },
    add: async ({ mailboxId, name, html }, userId) => {
      if (mailboxId) {
        await db.insert(template).values({ mailboxId, name, html });
        return;
      }
      await db.insert(template).values({ userId, name, html });
    },
    update: async (id, { name, html }) => {
      await db.update(template).set({ name, html }).where(eq(template.id, id));
    },
    remove: async (id) => {
      await db.delete(template).where(eq(template.id, id));
    },
  };
}
