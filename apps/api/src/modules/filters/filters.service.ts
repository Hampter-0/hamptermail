import type { FilterSettings, MailFilters, SaveMailFiltersInput } from "@hamptermail/shared";
import type { MailAccount } from "../mail/imap-pool.js";
import type { MailAccounts, MailReader } from "../mail/mail-accounts.js";
import { OWN_SCRIPT, readFilters } from "./current-filters.js";
import { FilterError } from "./filter-error.js";
import { readSettings, writeScript } from "./filter-script.js";
import { followFolder } from "./follow-folder.js";
import type { ScriptInfo, Scripts, ScriptStore } from "./script-store.js";

// Undefined means the mailbox isn't there, or isn't shared with this user.
export interface FiltersService {
  read: (reader: MailReader) => Promise<MailFilters | undefined>;
  save: (reader: MailReader, input: SaveMailFiltersInput) => Promise<MailFilters | undefined>;
  // For after a folder got another name.
  followFolder: (account: MailAccount, from: string, to: string) => Promise<void>;
}

interface FiltersDeps {
  accounts: MailAccounts;
  store: ScriptStore;
}

type OtherScript = NonNullable<FilterSettings["otherScript"]>;

// Two answers to one message is an error, and then none of the filters work.
async function alsoAnswers(scripts: Scripts, { name }: OtherScript) {
  return /\bvacation\b/.test(await scripts.read(name));
}

// Our own script can hold rules of another app. Those move out before we write over them.
async function rescue(scripts: Scripts, other: OtherScript | null) {
  const names = (await scripts.list()).map(({ name }) => name);
  if (!names.includes(OWN_SCRIPT)) {
    return other;
  }
  const script = await scripts.read(OWN_SCRIPT);
  if (readSettings(script)) {
    return other;
  }

  let number = 1;
  while (names.includes(`${OWN_SCRIPT}-other-${String(number)}`)) {
    number += 1;
  }
  const name = `${OWN_SCRIPT}-other-${String(number)}`;
  await scripts.write(name, script);
  if (other?.name !== OWN_SCRIPT) {
    return other;
  }
  return { ...other, name };
}

// A .dovecot.sieve that someone put on the server by hand isn't in the list, until our script
// takes its place. Then the mail server keeps it as a script of its own.
async function findLooseFile(scripts: Scripts, before: ScriptInfo[]) {
  const known = before.map(({ name }) => name);
  const added = (await scripts.list()).find(({ name }) => !known.includes(name));
  return added && { name: added.name, enabled: true };
}

async function saveFilters(scripts: Scripts, input: SaveMailFiltersInput) {
  const { version, keepOtherScript, filters, autoReply } = input;
  const current = await readFilters(scripts);
  if (current.version !== version) {
    throw new FilterError("CHANGED");
  }

  let otherScript = current.otherScript;
  if (otherScript) {
    otherScript = { ...otherScript, enabled: keepOtherScript };
  }
  if (otherScript?.enabled && autoReply.enabled && (await alsoAnswers(scripts, otherScript))) {
    throw new FilterError("TWO_AUTO_REPLIES");
  }
  otherScript = await rescue(scripts, otherScript);
  await scripts.write(OWN_SCRIPT, writeScript({ filters, autoReply, otherScript }));
  const before = await scripts.list();
  await scripts.activate(OWN_SCRIPT);

  const loose = await findLooseFile(scripts, before);
  if (loose) {
    const enabled = !autoReply.enabled || !(await alsoAnswers(scripts, loose));
    const settings = { filters, autoReply, otherScript: { ...loose, enabled } };
    await scripts.write(OWN_SCRIPT, writeScript(settings));
  }
  return readFilters(scripts);
}

export function createFiltersService({ accounts, store }: FiltersDeps): FiltersService {
  async function withScripts<T>(reader: MailReader, task: (scripts: Scripts) => Promise<T>) {
    const account = await accounts.find(reader, "canManageSettings");
    return account && store.use(account, task);
  }

  return {
    read: (reader) => withScripts(reader, readFilters),
    save: (reader, input) => withScripts(reader, (scripts) => saveFilters(scripts, input)),
    followFolder: (account, from, to) =>
      store.use(account, (scripts) => followFolder(scripts, from, to)),
  };
}
