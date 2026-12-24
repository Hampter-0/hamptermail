import type { ImapFlow } from "imapflow";
import { atom, numbersIn, runCommand } from "./imap-command.js";

// The numbers follow when a message got into this folder, so one that was moved here would jump
// to the top.
export async function newestFirst(client: ImapFlow, uids: number[]) {
  if (uids.length < 2 || !client.capabilities.has("SORT")) {
    return uids.toSorted((a, b) => b - a);
  }
  const wanted = new Set(uids);
  const attributes = [[atom("ARRIVAL")], atom("UTF-8"), atom("ALL")];
  const sorted = numbersIn(await runCommand(client, "UID SORT", attributes, "SORT"));
  return sorted.filter((uid) => wanted.has(uid)).reverse();
}
