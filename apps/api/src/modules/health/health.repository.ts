import { type Database, sql } from "@hamptermail/db";

export interface HealthRepository {
  pingDatabase: () => Promise<void>;
}

export function createHealthRepository(db: Database): HealthRepository {
  return {
    pingDatabase: async () => {
      await db.execute(sql`select 1`);
    },
  };
}
