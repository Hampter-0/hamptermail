import { and, eq, knownDevice, type Database } from "@hamptermail/db";
import { z } from "zod";

export interface DevicesRepository {
  isKnown: (userId: string, deviceId: string) => Promise<boolean>;
  hasAny: (userId: string) => Promise<boolean>;
  add: (userId: string) => Promise<string>;
}

export function createDevicesRepository(db: Database): DevicesRepository {
  return {
    isKnown: async (userId, deviceId) => {
      // the id comes from a cookie and Postgres throws on anything that isn't a uuid
      if (!z.uuid().safeParse(deviceId).success) {
        return false;
      }
      const rows = await db
        .update(knownDevice)
        .set({ updatedAt: new Date() })
        .where(and(eq(knownDevice.id, deviceId), eq(knownDevice.userId, userId)))
        .returning({ id: knownDevice.id });
      return rows.length > 0;
    },
    hasAny: async (userId) => {
      const rows = await db
        .select({ id: knownDevice.id })
        .from(knownDevice)
        .where(eq(knownDevice.userId, userId))
        .limit(1);
      return rows.length > 0;
    },
    add: async (userId) => {
      const [row] = await db
        .insert(knownDevice)
        .values({ userId })
        .returning({ id: knownDevice.id });
      if (!row) {
        throw new Error("Could not store the device");
      }
      return row.id;
    },
  };
}
