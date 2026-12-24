import type { ImapFlow } from "imapflow";
import { atom, numbersIn, runCommand } from "./imap-command.js";

export interface Conversation {
  // The number of its first message, which stays the same when answers come in.
  id: number;
  uids: number[];
}

// REFS only looks at who answers what. REFERENCES also joins messages with the same subject.
const ALGORITHMS = ["REFS", "REFERENCES"];

async function firstMessages(client: ImapFlow) {
  const first = new Map<number, number>();
  const algorithm = ALGORITHMS.find((name) => client.capabilities.has(`THREAD=${name}`));
  if (!algorithm) {
    return first;
  }
  const attributes = [atom(algorithm), atom("UTF-8"), atom("ALL")];
  for (const thread of await runCommand(client, "UID THREAD", attributes, "THREAD")) {
    const uids = numbersIn([thread]);
    for (const uid of uids) {
      first.set(uid, uids[0] ?? uid);
    }
  }
  return first;
}

// Keeps the order: a conversation is where its first uid in the list is.
export function groupByFirst(uids: number[], first: Map<number, number>): Conversation[] {
  const conversations = new Map<number, Conversation>();
  for (const uid of uids) {
    const id = first.get(uid) ?? uid;
    const conversation = conversations.get(id) ?? { id, uids: [] };
    conversation.uids.push(uid);
    conversations.set(id, conversation);
  }
  return [...conversations.values()];
}

// Works on the folder that is open. A server that can't do this gives one message each.
export async function groupConversations(client: ImapFlow, uids: number[]) {
  return groupByFirst(uids, await firstMessages(client));
}
