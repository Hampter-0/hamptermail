import { asc, eq, user, type Database } from "@hamptermail/db";
import type { InviteUserInput, ManagedUser, UpdateUserInput } from "@hamptermail/shared";

export interface UsersRepository {
  list: () => Promise<ManagedUser[]>;
  find: (id: string) => Promise<ManagedUser | undefined>;
  // Returns undefined when the email is taken.
  add: (input: InviteUserInput) => Promise<ManagedUser | undefined>;
  update: (id: string, input: UpdateUserInput) => Promise<boolean>;
  remove: (id: string) => Promise<boolean>;
}

type UserRow = typeof user.$inferSelect;

function toManagedUser(row: UserRow): ManagedUser {
  const { id, name, email, role, twoFactorEnabled, emailVerified, image } = row;
  return { id, name, email, role, twoFactorEnabled, image, pending: !emailVerified };
}

export function createUsersRepository(db: Database): UsersRepository {
  return {
    list: async () => (await db.select().from(user).orderBy(asc(user.name))).map(toManagedUser),
    find: async (id) => {
      const [found] = await db.select().from(user).where(eq(user.id, id));
      return found && toManagedUser(found);
    },
    add: async (input) => {
      const [added] = await db.insert(user).values(input).onConflictDoNothing().returning();
      return added && toManagedUser(added);
    },
    update: async (id, { name, role }) => {
      const updated = await db
        .update(user)
        .set({ name, role })
        .where(eq(user.id, id))
        .returning({ id: user.id });
      return updated.length > 0;
    },
    remove: async (id) => {
      const removed = await db.delete(user).where(eq(user.id, id)).returning({ id: user.id });
      return removed.length > 0;
    },
  };
}
