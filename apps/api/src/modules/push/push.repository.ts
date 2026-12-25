import { eq, mailboxAccess, pushDevice, type Database } from "@hamptermail/db";
import type { PushDeviceInput } from "@hamptermail/shared";

export interface PushDevice {
  token: string;
  userId: string;
}

export interface PushRepository {
  // A phone where someone else signs in goes along with them.
  save: (userId: string, device: PushDeviceInput) => Promise<void>;
  remove: (token: string) => Promise<void>;
  // Who wants to hear about each mailbox, and may read it right now.
  devicesByMailbox: () => Promise<Map<string, PushDevice[]>>;
}

export function createPushRepository(db: Database): PushRepository {
  return {
    save: async (userId, { token, muted }) => {
      await db
        .insert(pushDevice)
        .values({ token, userId, muted })
        .onConflictDoUpdate({
          target: pushDevice.token,
          set: { userId, muted, updatedAt: new Date() },
        });
    },
    remove: async (token) => {
      await db.delete(pushDevice).where(eq(pushDevice.token, token));
    },
    devicesByMailbox: async () => {
      const rows = await db
        .select({ device: pushDevice, mailboxId: mailboxAccess.mailboxId })
        .from(pushDevice)
        .innerJoin(mailboxAccess, eq(mailboxAccess.userId, pushDevice.userId));
      const wanted = rows.filter(({ device, mailboxId }) => !device.muted.includes(mailboxId));
      const devices = new Map<string, PushDevice[]>();
      for (const { device, mailboxId } of wanted) {
        const { token, userId } = device;
        devices.set(mailboxId, [...(devices.get(mailboxId) ?? []), { token, userId }]);
      }
      return devices;
    },
  };
}
