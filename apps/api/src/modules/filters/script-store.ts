import type { MailAccount } from "../mail/imap-pool.js";
import { MailboxUnavailableError } from "../mail/mailbox-unavailable-error.js";
import { FilterError } from "./filter-error.js";
import { connectSieve, type SieveConnection } from "./sieve-connection.js";
import { sieveString } from "./sieve-string.js";

export interface ScriptInfo {
  name: string;
  // Only one script runs at a time.
  active: boolean;
}

// The filter scripts of one mailbox, which live on the mail server.
export interface Scripts {
  list: () => Promise<ScriptInfo[]>;
  read: (name: string) => Promise<string>;
  // Fails when the mail server finds a mistake in it.
  write: (name: string, content: string) => Promise<void>;
  activate: (name: string) => Promise<void>;
}

export interface ScriptStore {
  use: <T>(account: MailAccount, task: (scripts: Scripts) => Promise<T>) => Promise<T>;
}

function scriptsOver({ request }: SieveConnection): Scripts {
  async function run(command: string) {
    const response = await request(command).catch(() => {
      throw new MailboxUnavailableError("UNREACHABLE");
    });
    if (!response.ok) {
      throw new FilterError("REFUSED", response.message);
    }
    return response.lines;
  }

  return {
    list: async () => {
      const lines = await run("LISTSCRIPTS");
      return lines.map(([name, state]) => ({
        name: name?.text ?? "",
        active: state?.text.toUpperCase() === "ACTIVE",
      }));
    },
    read: async (name) => {
      const [content] = await run(`GETSCRIPT ${sieveString(name)}`);
      return content?.[0]?.text ?? "";
    },
    write: async (name, content) => {
      const size = String(Buffer.byteLength(content));
      await run(`PUTSCRIPT ${sieveString(name)} {${size}+}\r\n${content}`);
    },
    activate: async (name) => {
      await run(`SETACTIVE ${sieveString(name)}`);
    },
  };
}

export function createSieveScriptStore(): ScriptStore {
  return {
    use: async (account, task) => {
      const connection = await connectSieve(account);
      try {
        return await task(scriptsOver(connection));
      } finally {
        connection.close();
      }
    },
  };
}
