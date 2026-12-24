import type { AddContactInput } from "@hamptermail/shared";
import { failure, type FakeApiState } from "./fake-api.js";

const noContent = () => new Response(null, { status: 204 });

function addContact(state: FakeApiState, input: AddContactInput) {
  if (state.contacts.some(({ address }) => address === input.address)) {
    return failure(409);
  }
  state.contacts.push({ ...input, id: "new", canEdit: true });
  return noContent();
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
