import { eq, sql, userPreference, type Database } from "@hamptermail/db";
import type { ChangePreferencesInput } from "@hamptermail/shared";

export interface PreferencesRepository {
  find: (userId: string) => Promise<Record<string, unknown> | undefined>;
  change: (userId: string, values: ChangePreferencesInput) => Promise<void>;
}

export function createPreferencesRepository(db: Database): PreferencesRepository {
  return {
    find: async (userId) => {
      const [found] = await db
        .select({ values: userPreference.values })
        .from(userPreference)
        .where(eq(userPreference.userId, userId));
      return found?.values;
    },
    change: async (userId, values) => {
      await db
        .insert(userPreference)
        .values({ userId, values })
        .onConflictDoUpdate({
          target: userPreference.userId,
          // Merged by the database, so two changes at once don't undo each other.
          set: { values: sql`${userPreference.values} || excluded.values`, updatedAt: new Date() },
        });
    },
  };
}
