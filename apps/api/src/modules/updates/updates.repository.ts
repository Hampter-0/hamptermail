import { and, eq, updateMail, user, type Database } from "@hamptermail/db";

export interface UpdateReader {
  id: string;
  name: string;
  email: string;
}

export interface UpdatesRepository {
  adminsToTell: (version: string) => Promise<UpdateReader[]>;
  markTold: (userId: string, version: string) => Promise<void>;
}

export function createUpdatesRepository(db: Database): UpdatesRepository {
  return {
    adminsToTell: async (version) => {
      const rows = await db
        .select({ id: user.id, name: user.name, email: user.email, told: updateMail.version })
        .from(user)
        .leftJoin(updateMail, eq(updateMail.userId, user.id))
        // Someone who didn't accept the invite yet can't do anything with it.
        .where(and(eq(user.role, "admin"), eq(user.emailVerified, true)));
      return rows
        .filter(({ told }) => told !== version)
        .map(({ id, name, email }) => ({ id, name, email }));
    },
    markTold: async (userId, version) => {
      await db
        .insert(updateMail)
        .values({ userId, version })
        .onConflictDoUpdate({ target: updateMail.userId, set: { version, updatedAt: new Date() } });
    },
  };
}
