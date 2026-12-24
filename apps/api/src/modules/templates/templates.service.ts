import type { AddTemplateInput, Template, UpdateTemplateInput } from "@hamptermail/shared";
import type { MailboxesRepository } from "../mailboxes/mailboxes.repository.js";
import type { TemplatesRepository } from "./templates.repository.js";

export type TemplateResult = "ok" | "not-found" | "forbidden";

export interface TemplatesService {
  list: (userId: string) => Promise<Template[]>;
  add: (userId: string, input: AddTemplateInput) => Promise<TemplateResult>;
  update: (userId: string, id: string, input: UpdateTemplateInput) => Promise<TemplateResult>;
  remove: (userId: string, id: string) => Promise<TemplateResult>;
}

export function createTemplatesService(
  repository: TemplatesRepository,
  mailboxes: Pick<MailboxesRepository, "findRights">,
): TemplatesService {
  async function checkMailbox(mailboxId: string, userId: string): Promise<TemplateResult> {
    const rights = await mailboxes.findRights(mailboxId, userId);
    if (!rights) {
      return "not-found";
    }
    if (!rights.canManageSettings) {
      return "forbidden";
    }
    return "ok";
  }

  async function checkTemplate(id: string, userId: string): Promise<TemplateResult> {
    const owner = await repository.findOwner(id);
    if (owner?.mailboxId) {
      return checkMailbox(owner.mailboxId, userId);
    }
    if (owner?.userId !== userId) {
      return "not-found";
    }
    return "ok";
  }

  return {
    list: (userId) => repository.listForUser(userId),
    add: async (userId, input) => {
      if (input.mailboxId) {
        const result = await checkMailbox(input.mailboxId, userId);
        if (result !== "ok") {
          return result;
        }
      }
      await repository.add(input, userId);
      return "ok";
    },
    update: async (userId, id, input) => {
      const result = await checkTemplate(id, userId);
      if (result === "ok") {
        await repository.update(id, input);
      }
      return result;
    },
    remove: async (userId, id) => {
      const result = await checkTemplate(id, userId);
      if (result === "ok") {
        await repository.remove(id);
      }
      return result;
    },
  };
}
