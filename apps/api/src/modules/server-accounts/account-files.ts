import { constants } from "node:fs";
import { access, open, readFile } from "node:fs/promises";
import path from "node:path";
import type { ServerAccountsStatus } from "@hamptermail/shared";

// The settings folder of docker-mailserver, which notices changes in it by itself.
export interface AccountFiles {
  status: () => Promise<ServerAccountsStatus>;
  readAccounts: () => Promise<string>;
  readAliases: () => Promise<string>;
  // One change at a time, so two of them can't overwrite each other.
  changeAccounts: (change: (text: string) => string) => Promise<void>;
}

function hasCode(error: unknown, code: string) {
  return error instanceof Error && "code" in error && error.code === code;
}

async function canAccess(file: string, mode: number) {
  try {
    await access(file, mode);
    return true;
  } catch {
    return false;
  }
}

// In place, because we may only touch this file and not the folder around it.
async function overwrite(file: string, text: string) {
  const handle = await open(file, "r+");
  try {
    const bytes = Buffer.from(text);
    await handle.write(bytes, 0, bytes.length, 0);
    await handle.truncate(bytes.length);
    await handle.sync();
  } finally {
    await handle.close();
  }
}

export function createAccountFiles(folder: string | undefined): AccountFiles {
  const accountsFile = path.join(folder ?? "", "postfix-accounts.cf");
  const aliasesFile = path.join(folder ?? "", "postfix-virtual.cf");
  let lastChange: Promise<unknown> = Promise.resolve();

  async function change(edit: (text: string) => string) {
    await overwrite(accountsFile, edit(await readFile(accountsFile, "utf8")));
  }

  return {
    status: async () => {
      if (!folder) {
        return "off";
      }
      if (!(await canAccess(accountsFile, constants.R_OK))) {
        return "not-found";
      }
      if (!(await canAccess(accountsFile, constants.W_OK))) {
        return "read-only";
      }
      return "ready";
    },
    readAccounts: () => readFile(accountsFile, "utf8"),
    readAliases: async () => {
      try {
        return await readFile(aliasesFile, "utf8");
      } catch (error) {
        if (hasCode(error, "ENOENT")) {
          return "";
        }
        throw error;
      }
    },
    changeAccounts: (edit) => {
      const changing = lastChange.then(() => change(edit));
      lastChange = changing.catch(() => undefined);
      return changing;
    },
  };
}
