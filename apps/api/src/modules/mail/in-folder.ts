import type { ImapFlow } from "imapflow";

function isMissingFolder(error: unknown) {
  return error instanceof Error && "mailboxMissing" in error;
}

// Opens the folder and keeps others off the connection meanwhile. Undefined when it's gone.
export async function inFolder<T>(client: ImapFlow, folder: string, task: () => Promise<T>) {
  let lock;
  try {
    lock = await client.getMailboxLock(folder);
  } catch (error) {
    if (isMissingFolder(error)) {
      return undefined;
    }
    throw error;
  }
  try {
    return await task();
  } finally {
    lock.release();
  }
}
