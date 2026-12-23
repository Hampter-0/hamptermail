import type { Domain, SaveDomainInput } from "@hamptermail/shared";
import type { DomainsRepository } from "./domains.repository.js";

export type RemoveDomainResult = "ok" | "not-found" | "has-mailboxes";

export interface DomainsService {
  list: () => Promise<Domain[]>;
  add: (input: SaveDomainInput) => Promise<boolean>;
  update: (id: string, input: SaveDomainInput) => Promise<boolean>;
  remove: (id: string) => Promise<RemoveDomainResult>;
}

export function createDomainsService(repository: DomainsRepository): DomainsService {
  return {
    list: () => repository.list(),
    add: (input) => repository.add(input),
    // The name stays: the addresses of its mailboxes are built on it.
    update: (id, input) => repository.updateServer(id, input),
    remove: async (id) => {
      if ((await repository.countMailboxes(id)) > 0) {
        return "has-mailboxes";
      }
      if (!(await repository.remove(id))) {
        return "not-found";
      }
      return "ok";
    },
  };
}
