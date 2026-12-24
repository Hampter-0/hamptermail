import type {
  LinkMailboxInput,
  Mailbox,
  MailboxAccess,
  MailLoginFailure,
  MyMailbox,
  UpdateMailboxInput,
} from "@hamptermail/shared";
import type { SecretBox } from "../../lib/secret-box.js";
import type { DomainsRepository } from "../domains/domains.repository.js";
import type { CheckMailLogin } from "./check-mail-login.js";
import type { MailboxesRepository } from "./mailboxes.repository.js";

export type LinkMailboxResult = "ok" | "UNKNOWN_DOMAIN" | "ALREADY_LINKED" | MailLoginFailure;
export type UpdateMailboxResult = "ok" | "not-found" | MailLoginFailure;

export interface MailboxesService {
  list: () => Promise<Mailbox[]>;
  listForUser: (userId: string) => Promise<MyMailbox[]>;
  link: (input: LinkMailboxInput, linkedBy: string) => Promise<LinkMailboxResult>;
  update: (id: string, input: UpdateMailboxInput) => Promise<UpdateMailboxResult>;
  setSignature: (
    id: string,
    userId: string,
    signature: string,
  ) => Promise<"ok" | "not-found" | "forbidden">;
  setAccess: (id: string, access: MailboxAccess[]) => Promise<boolean>;
  remove: (id: string) => Promise<boolean>;
}

interface MailboxesDeps {
  repository: MailboxesRepository;
  domains: Pick<DomainsRepository, "findByName">;
  passwords: SecretBox;
  checkLogin: CheckMailLogin;
}

const allRights = {
  canSend: true,
  canDelete: true,
  canManageFolders: true,
  canManageSettings: true,
};

export function createMailboxesService({
  repository,
  domains,
  passwords,
  checkLogin,
}: MailboxesDeps): MailboxesService {
  return {
    list: () => repository.list(),
    listForUser: (userId) => repository.listForUser(userId),
    link: async ({ address, displayName, password }, linkedBy) => {
      const domain = await domains.findByName(address.slice(address.lastIndexOf("@") + 1));
      if (!domain) {
        return "UNKNOWN_DOMAIN";
      }
      const failure = await checkLogin(domain, { address, password });
      if (failure) {
        return failure;
      }

      const encryptedPassword = passwords.encrypt(password, address);
      const added = await repository.add(
        { domainId: domain.id, address, displayName, encryptedPassword },
        // They know its password anyway, so save them a step.
        [{ userId: linkedBy, ...allRights }],
      );
      if (!added) {
        return "ALREADY_LINKED";
      }
      return "ok";
    },
    update: async (id, { displayName, password }) => {
      const current = await repository.find(id);
      if (!current) {
        return "not-found";
      }
      if (!password) {
        await repository.update(id, { displayName });
        return "ok";
      }

      const { address, server } = current;
      const failure = await checkLogin(server, { address, password });
      if (failure) {
        return failure;
      }
      const encryptedPassword = passwords.encrypt(password, address);
      await repository.update(id, { displayName, encryptedPassword });
      return "ok";
    },
    setSignature: async (id, userId, signature) => {
      const rights = await repository.findRights(id, userId);
      if (!rights) {
        return "not-found";
      }
      if (!rights.canManageSettings) {
        return "forbidden";
      }
      await repository.setSignature(id, signature);
      return "ok";
    },
    setAccess: async (id, access) => {
      if (!(await repository.find(id))) {
        return false;
      }
      await repository.setAccess(id, access);
      return true;
    },
    remove: (id) => repository.remove(id),
  };
}
