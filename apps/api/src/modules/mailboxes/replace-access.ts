import { eq, inArray, mailboxAccess, user, type Database } from "@hamptermail/db";
import type { MailboxAccess } from "@hamptermail/shared";

type Writer = Pick<Database, "select" | "insert" | "delete">;

export async function replaceAccess(db: Writer, mailboxId: string, access: MailboxAccess[]) {
  await db.delete(mailboxAccess).where(eq(mailboxAccess.mailboxId, mailboxId));
  if (access.length === 0) {
    return;
  }
  // Someone may have been removed while the admin had the dialog open.
  const userIds = access.map((entry) => entry.userId);
  const existing = await db.select({ id: user.id }).from(user).where(inArray(user.id, userIds));
  const rows = access
    .filter((entry) => existing.some(({ id }) => id === entry.userId))
    .map((entry) => ({ ...entry, mailboxId }));
  if (rows.length > 0) {
    await db.insert(mailboxAccess).values(rows).onConflictDoNothing();
  }
}
