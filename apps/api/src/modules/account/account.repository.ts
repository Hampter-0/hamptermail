import { and, eq, twoFactor, user, userPicture, type Database } from "@hamptermail/db";

export interface Picture {
  type: string;
  data: string;
}

export interface AccountRepository {
  usesApp: (userId: string) => Promise<boolean>;
  setName: (userId: string, name: string) => Promise<void>;
  isEmailTaken: (email: string) => Promise<boolean>;
  setEmail: (userId: string, email: string) => Promise<void>;
  findPicture: (userId: string) => Promise<Picture | undefined>;
  setPicture: (userId: string, picture: Picture, url: string) => Promise<void>;
  removePicture: (userId: string) => Promise<void>;
}

export function createAccountRepository(db: Database): AccountRepository {
  return {
    usesApp: async (userId) => {
      const found = await db
        .select({ id: twoFactor.id })
        .from(twoFactor)
        .where(and(eq(twoFactor.userId, userId), eq(twoFactor.verified, true)));
      return found.length > 0;
    },
    setName: async (userId, name) => {
      await db.update(user).set({ name }).where(eq(user.id, userId));
    },
    isEmailTaken: async (email) => {
      const found = await db.select({ id: user.id }).from(user).where(eq(user.email, email));
      return found.length > 0;
    },
    setEmail: async (userId, email) => {
      await db.update(user).set({ email }).where(eq(user.id, userId));
    },
    findPicture: async (userId) => {
      const [found] = await db.select().from(userPicture).where(eq(userPicture.userId, userId));
      return found;
    },
    setPicture: (userId, picture, url) =>
      db.transaction(async (tx) => {
        await tx
          .insert(userPicture)
          .values({ userId, ...picture })
          .onConflictDoUpdate({ target: userPicture.userId, set: picture });
        await tx.update(user).set({ image: url }).where(eq(user.id, userId));
      }),
    removePicture: (userId) =>
      db.transaction(async (tx) => {
        await tx.delete(userPicture).where(eq(userPicture.userId, userId));
        await tx.update(user).set({ image: null }).where(eq(user.id, userId));
      }),
  };
}
