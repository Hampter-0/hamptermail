import { asc, eq, passkey, session, twoFactor, user, type Database } from "@hamptermail/db";

export interface RescueUser {
  id: string;
  name: string;
  email: string;
  role: "admin" | "user";
  twoFactorEnabled: boolean;
}

export interface RescueRepository {
  list: () => Promise<RescueUser[]>;
  find: (email: string) => Promise<RescueUser | undefined>;
  makeAdmin: (userId: string) => Promise<void>;
  disableTwoFactor: (userId: string) => Promise<void>;
  // Also removes passkeys and signs out every browser.
  clearSignIn: (userId: string) => Promise<void>;
}

const fields = {
  id: user.id,
  name: user.name,
  email: user.email,
  role: user.role,
  twoFactorEnabled: user.twoFactorEnabled,
};

export function createRescueRepository(db: Database): RescueRepository {
  async function disableTwoFactor(tx: Pick<Database, "delete" | "update">, userId: string) {
    await tx.delete(twoFactor).where(eq(twoFactor.userId, userId));
    await tx.update(user).set({ twoFactorEnabled: false }).where(eq(user.id, userId));
  }

  return {
    list: () => db.select(fields).from(user).orderBy(asc(user.name)),
    find: async (email) => {
      const [found] = await db.select(fields).from(user).where(eq(user.email, email));
      return found;
    },
    makeAdmin: async (userId) => {
      await db.update(user).set({ role: "admin" }).where(eq(user.id, userId));
    },
    disableTwoFactor: (userId) => db.transaction((tx) => disableTwoFactor(tx, userId)),
    clearSignIn: (userId) =>
      db.transaction(async (tx) => {
        await disableTwoFactor(tx, userId);
        await tx.delete(passkey).where(eq(passkey.userId, userId));
        await tx.delete(session).where(eq(session.userId, userId));
      }),
  };
}
