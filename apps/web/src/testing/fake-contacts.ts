import type { AddContactInput, ImportContactsInput } from "@hamptermail/shared";
import { failure, type FakeApiState } from "./fake-api.js";

const noContent = () => new Response(null, { status: 204 });

function addContact(state: FakeApiState, input: AddContactInput) {
  if (state.contacts.some(({ address }) => address === input.address)) {
    return failure(409);
  }
  state.contacts.push({ ...input, id: "new", canEdit: true });
  return noContent();
}

function importContacts(state: FakeApiState, { mailboxId, contacts }: ImportContactsInput) {
  const known = state.contacts.map(({ address }) => address);
  const added = contacts.filter(({ address }) => !known.includes(address));
  state.contacts.push(
    ...added.map((contact) => ({ ...contact, mailboxId, id: contact.address, canEdit: true })),
  );
  return Response.json({ added: added.length });
}

function suggest(state: FakeApiState, search: string) {
  const found = state.suggestions.filter(({ name, address }) =>
    `${name} ${address}`.toLowerCase().includes(search.toLowerCase()),
  );
  return Response.json(found);
}

export function respondToContacts(state: FakeApiState, route: string, body: unknown) {
  const [path = "", query = ""] = route.split("?");
  const routes: Record<string, (() => Response) | undefined> = {
    "GET /api/contacts": () => Response.json(state.contacts),
    "POST /api/contacts": () => addContact(state, body as AddContactInput),
    "POST /api/contacts/import": () => importContacts(state, body as ImportContactsInput),
    "DELETE /api/contacts/new": () => {
      state.contacts = [];
      return noContent();
    },
    "GET /api/my-mailboxes/support/suggestions": () =>
      suggest(state, new URLSearchParams(query).get("search") ?? ""),
    "DELETE /api/my-mailboxes/support/suggestions/bob%40example.org": () => {
      state.suggestions = state.suggestions.filter(({ address }) => address !== "bob@example.org");
      return noContent();
    },
  };
  return routes[path]?.();
}
