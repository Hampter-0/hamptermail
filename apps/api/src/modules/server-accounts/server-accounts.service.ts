import { setTimeout as sleep } from "node:timers/promises";
import type { CreateAccountInput, ServerAccounts } from "@hamptermail/shared";
import bcrypt from "bcryptjs";
import type { DomainsRepository } from "../domains/domains.repository.js";
import type { MailboxesRepository } from "../mailboxes/mailboxes.repository.js";
import type { MailboxesService } from "../mailboxes/mailboxes.service.js";
import type { AccountFiles } from "./account-files.js";
import {
  addAccount,
  readAddresses,
  readAliases,
  removeAccount,
  replaceHash,
} from "./account-lines.js";

export type CreateAccountResult =
  "ok" | "UNKNOWN_DOMAIN" | "ACCOUNT_EXISTS" | "IS_ALIAS" | "ALREADY_LINKED" | "CREATED_NOT_LINKED";
export type ChangePasswordResult = "ok" | "not-found" | "CHANGED_NOT_SAVED";
export type DeleteAccountResult = "ok" | "not-found" | "LAST_ACCOUNT" | "HAS_ALIASES";

export interface ServerAccountsService {
  overview: () => Promise<ServerAccounts>;
  create: (input: CreateAccountInput, createdBy: string) => Promise<CreateAccountResult>;
  changePassword: (mailboxId: string, password: string) => Promise<ChangePasswordResult>;
  remove: (mailboxId: string) => Promise<DeleteAccountResult>;
}

interface ServerAccountsDeps {
  files: AccountFiles;
  domains: Pick<DomainsRepository, "findByName">;
  repository: Pick<MailboxesRepository, "find" | "list">;
  mailboxes: Pick<MailboxesService, "link" | "update" | "remove">;
  waits?: number[];
}

// The mail server needs a few seconds to notice. Few tries, because fail2ban counts them.
const WAITS_MS = [6_000, 6_000, 10_000];

async function hashPassword(password: string) {
  return `{BLF-CRYPT}${await bcrypt.hash(password, 10)}`;
}

export function createServerAccountsService({
  files,
  domains,
  repository,
  mailboxes,
  waits = WAITS_MS,
}: ServerAccountsDeps): ServerAccountsService {
  async function onceItWorks(attempt: () => Promise<string>) {
    let result = "WRONG_PASSWORD";
    for (const wait of waits) {
      await sleep(wait);
      result = await attempt();
      if (result !== "WRONG_PASSWORD") {
        return result;
      }
    }
    return result;
  }

  async function addresses() {
    if ((await files.status()) !== "ready") {
      return [];
    }
    return readAddresses(await files.readAccounts());
  }

  // Undefined when we can't change this one: not linked, or not on this mail server.
  async function findAccount(mailboxId: string) {
    const found = await repository.find(mailboxId);
    if (!found || !(await addresses()).includes(found.address)) {
      return undefined;
    }
    const linked = await repository.list();
    return linked.find((mailbox) => mailbox.id === mailboxId);
  }

  async function whyNotCreate(address: string): Promise<CreateAccountResult> {
    if (!(await domains.findByName(address.slice(address.lastIndexOf("@") + 1)))) {
      return "UNKNOWN_DOMAIN";
    }
    if ((await addresses()).includes(address)) {
      return "ACCOUNT_EXISTS";
    }
    if (readAliases(await files.readAliases()).some(({ alias }) => alias === address)) {
      return "IS_ALIAS";
    }
    if ((await repository.list()).some((mailbox) => mailbox.address === address)) {
      return "ALREADY_LINKED";
    }
    return "ok";
  }

  return {
    overview: async () => ({ status: await files.status(), addresses: await addresses() }),
    create: async (input, createdBy) => {
      const problem = await whyNotCreate(input.address);
      if (problem !== "ok") {
        return problem;
      }
      const hash = await hashPassword(input.password);
      await files.changeAccounts((text) => {
        if (readAddresses(text).includes(input.address)) {
          return text;
        }
        return addAccount(text, input.address, hash);
      });
      if ((await onceItWorks(() => mailboxes.link(input, createdBy))) !== "ok") {
        return "CREATED_NOT_LINKED";
      }
      return "ok";
    },
    changePassword: async (mailboxId, password) => {
      const account = await findAccount(mailboxId);
      if (!account) {
        return "not-found";
      }
      const { address, displayName } = account;
      const hash = await hashPassword(password);
      await files.changeAccounts((text) => replaceHash(text, address, hash));
      const saved = await onceItWorks(() => mailboxes.update(mailboxId, { displayName, password }));
      if (saved !== "ok") {
        return "CHANGED_NOT_SAVED";
      }
      return "ok";
    },
    remove: async (mailboxId) => {
      const account = await findAccount(mailboxId);
      if (!account) {
        return "not-found";
      }
      // docker-mailserver doesn't start without any accounts.
      if ((await addresses()).length === 1) {
        return "LAST_ACCOUNT";
      }
      const aliases = readAliases(await files.readAliases());
      if (aliases.some(({ targets }) => targets.includes(account.address))) {
        return "HAS_ALIASES";
      }
      await files.changeAccounts((text) => removeAccount(text, account.address));
      await mailboxes.remove(mailboxId);
      return "ok";
    },
  };
}
