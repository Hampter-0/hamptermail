import type {
  AddContactInput,
  Contact,
  ImportContactsInput,
  ImportedContacts,
  Suggestion,
  UpdateContactInput,
} from "@hamptermail/shared";
import type { MailboxesRepository } from "../mailboxes/mailboxes.repository.js";
import type { ContactOwner, ContactsRepository } from "./contacts.repository.js";
import { MAX_SUGGESTIONS, type SuggestionsRepository } from "./suggestions.repository.js";

export type ContactResult = "ok" | "not-found" | "forbidden" | "taken";

export interface ContactsService {
  list: (userId: string) => Promise<Contact[]>;
  add: (userId: string, input: AddContactInput) => Promise<ContactResult>;
  importAll: (
    userId: string,
    input: ImportContactsInput,
  ) => Promise<ImportedContacts | ContactResult>;
  update: (userId: string, id: string, input: UpdateContactInput) => Promise<ContactResult>;
  remove: (userId: string, id: string) => Promise<ContactResult>;
  // Undefined when this user can't send from the mailbox.
  suggest: (userId: string, mailboxId: string, search: string) => Promise<Suggestion[] | undefined>;
  forget: (userId: string, mailboxId: string, address: string) => Promise<ContactResult>;
}

interface ContactsDeps {
  contacts: ContactsRepository;
  suggestions: SuggestionsRepository;
  mailboxes: Pick<MailboxesRepository, "findRights">;
}

export function createContactsService({
  contacts,
  suggestions,
  mailboxes,
}: ContactsDeps): ContactsService {
  async function checkMailbox(mailboxId: string, userId: string): Promise<ContactResult> {
    const rights = await mailboxes.findRights(mailboxId, userId);
    if (!rights) {
      return "not-found";
    }
    if (!rights.canSend) {
      return "forbidden";
    }
    return "ok";
  }

  async function checkOwner(
    owner: ContactOwner | undefined,
    userId: string,
  ): Promise<ContactResult> {
    if (owner?.mailboxId) {
      return checkMailbox(owner.mailboxId, userId);
    }
    if (owner?.userId !== userId) {
      return "not-found";
    }
    return "ok";
  }

  return {
    list: (userId) => contacts.listForUser(userId),
    add: async (userId, input) => {
      if (input.mailboxId) {
        const result = await checkMailbox(input.mailboxId, userId);
        if (result !== "ok") {
          return result;
        }
      }
      if (!(await contacts.add(input, userId))) {
        return "taken";
      }
      return "ok";
    },
    importAll: async (userId, input) => {
      if (input.mailboxId) {
        const result = await checkMailbox(input.mailboxId, userId);
        if (result !== "ok") {
          return result;
        }
      }
      return { added: await contacts.addAll(input, userId) };
    },
    update: async (userId, id, input) => {
      const owner = await contacts.findOwner(id);
      const result = await checkOwner(owner, userId);
      if (!owner || result !== "ok") {
        return result;
      }
      const same = await contacts.findByAddress(owner, input.address);
      if (same && same.id !== id) {
        return "taken";
      }
      await contacts.update(id, input);
      return "ok";
    },
    remove: async (userId, id) => {
      const result = await checkOwner(await contacts.findOwner(id), userId);
      if (result === "ok") {
        await contacts.remove(id);
      }
      return result;
    },
    suggest: async (userId, mailboxId, search) => {
      if ((await checkMailbox(mailboxId, userId)) !== "ok") {
        return undefined;
      }
      const [known, remembered] = await Promise.all([
        suggestions.findContacts(mailboxId, userId, search),
        suggestions.findRemembered(mailboxId, search),
      ]);
      const found = new Map<string, Suggestion>();
      for (const person of known) {
        found.set(person.address, { ...person, remembered: false });
      }
      for (const person of remembered) {
        if (!found.has(person.address)) {
          found.set(person.address, { ...person, remembered: true });
        }
      }
      return [...found.values()].slice(0, MAX_SUGGESTIONS);
    },
    forget: async (userId, mailboxId, address) => {
      const result = await checkMailbox(mailboxId, userId);
      if (result === "ok") {
        await suggestions.forget(mailboxId, address.toLowerCase());
      }
      return result;
    },
  };
}
