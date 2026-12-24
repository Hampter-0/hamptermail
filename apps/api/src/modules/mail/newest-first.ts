import type { ImapFlow } from "imapflow";

interface Untagged {
  attributes?: { value?: unknown }[];
}

// ImapFlow has no sort of its own, and leaves the method for other commands out of its types.
interface CommandRunner {
  exec: (
    command: string,
    attributes: unknown[],
    options: { untagged: Record<string, (untagged: Untagged) => Promise<void>> },
  ) => Promise<{ next: () => void }>;
}

const atom = (value: string) => ({ type: "ATOM", value });

async function sortByArrival(client: ImapFlow) {
  const uids: number[] = [];
  const runner = client as unknown as CommandRunner;
  const attributes = [[atom("ARRIVAL")], atom("UTF-8"), atom("ALL")];
  const response = await runner.exec("UID SORT", attributes, {
    untagged: {
      SORT: ({ attributes: values = [] }) => {
        for (const { value } of values) {
          uids.push(Number(value));
        }
        return Promise.resolve();
      },
    },
  });
  response.next();
  return uids;
}

// The numbers follow when a message got into this folder, so one that was moved here would jump
// to the top.
export async function newestFirst(client: ImapFlow, uids: number[]) {
  if (uids.length < 2 || !client.capabilities.has("SORT")) {
    return uids.toSorted((a, b) => b - a);
  }
  const wanted = new Set(uids);
  const sorted = await sortByArrival(client);
  return sorted.filter((uid) => wanted.has(uid)).reverse();
}
