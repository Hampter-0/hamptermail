import type { ImapFlow } from "imapflow";

export interface ImapValue {
  value?: unknown;
}
// What the server answers can hold lists inside lists.
export type ImapList = (ImapValue | ImapList)[];

// ImapFlow leaves the method for commands it doesn't know out of its types.
interface CommandRunner {
  exec: (
    command: string,
    attributes: unknown[],
    options: { untagged: Record<string, (untagged: { attributes?: ImapList }) => Promise<void>> },
  ) => Promise<{ next: () => void }>;
}

export const atom = (value: string) => ({ type: "ATOM", value });

// Runs a command by hand, and returns the one line it answers with.
export async function runCommand(
  client: ImapFlow,
  command: string,
  attributes: unknown[],
  answer: string,
) {
  const found: ImapList = [];
  const response = await (client as unknown as CommandRunner).exec(command, attributes, {
    untagged: {
      [answer]: ({ attributes: values = [] }) => {
        found.push(...values);
        return Promise.resolve();
      },
    },
  });
  response.next();
  return found;
}

export function numbersIn(list: ImapList): number[] {
  return list.flatMap((item) => {
    if (Array.isArray(item)) {
      return numbersIn(item);
    }
    return Number(item.value);
  });
}
