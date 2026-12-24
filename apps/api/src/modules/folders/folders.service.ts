import type { SavedFolder, SaveFolderInput } from "@hamptermail/shared";
import type { Logger } from "../../config/logger.js";
import type { FiltersService } from "../filters/filters.service.js";
import type { MailAccounts, MailReader } from "../mail/mail-accounts.js";
import type { MailStore } from "../mail/mail-store.js";

// Undefined means the folder doesn't exist, or that this user has no access to the mailbox.
export interface FoldersService {
  create: (reader: MailReader, input: SaveFolderInput) => Promise<SavedFolder | undefined>;
  change: (
    reader: MailReader,
    path: string,
    input: SaveFolderInput,
  ) => Promise<SavedFolder | undefined>;
  remove: (reader: MailReader, path: string) => Promise<boolean | undefined>;
  empty: (reader: MailReader, path: string) => Promise<boolean | undefined>;
}

interface FoldersDeps {
  accounts: MailAccounts;
  store: MailStore;
  filters: Pick<FiltersService, "followFolder">;
  logger: Logger;
}

export function createFoldersService({
  accounts,
  store,
  filters,
  logger,
}: FoldersDeps): FoldersService {
  return {
    create: async (reader, input) => {
      const account = await accounts.find(reader, "canManageFolders");
      return account && store.createFolder(account, input);
    },
    change: async (reader, path, input) => {
      const account = await accounts.find(reader, "canManageFolders");
      const saved = account && (await store.changeFolder(account, path, input));
      if (saved && saved.path !== path) {
        // Nobody has to wait for this: not every mail server has filters.
        filters.followFolder(account, path, saved.path).catch((error: unknown) => {
          logger.warn({ err: error }, "Could not update the filters after renaming a folder");
        });
      }
      return saved;
    },
    remove: async (reader, path) => {
      const account = await accounts.find(reader, "canManageFolders", "canDelete");
      return account && store.removeFolder(account, path);
    },
    empty: async (reader, path) => {
      const account = await accounts.find(reader, "canDelete");
      return account && store.emptyFolder(account, path);
    },
  };
}
