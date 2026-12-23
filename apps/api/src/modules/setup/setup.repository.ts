import { account, sql, user, type Database } from "@hamptermail/db";

export interface NewAdmin {
  name: string;
  email: string;
  passwordHash: string;
}

export interface SetupRepository {
  isComplete: () => Promise<boolean>;
  // Returns false when another request completed setup first.
  createFirstAdmin: (admin: NewAdmin) => Promise<boolean>;
}

type Reader = Pick<Database, "select">;

async function hasUsers(db: Reader) {
  const rows = await db.select({ id: user.id }).from(user).limit(1);
  return rows.length > 0;
}

export function createSetupRepository(db: Database): SetupRepository {
  return {
    isComplete: () => hasUsers(db),
    createFirstAdmin: ({ name, email, passwordHash }) =>
      db.transaction(async (tx) => {
        // Two setup requests at once must not end up with two admins.
        await tx.execute(sql`lock table ${user} in exclusive mode`);
        if (await hasUsers(tx)) {
          return false;
        }

        const [admin] = await tx
          .insert(user)
          .values({ name, email, emailVerified: true, role: "admin" })
          .returning({ id: user.id });
        if (!admin) {
          throw new Error("Failed to create the admin account");
        }
        await tx.insert(account).values({
          userId: admin.id,
          providerId: "credential",
          accountId: admin.id,
          password: passwordHash,
        });
        return true;
      }),
  };
}
