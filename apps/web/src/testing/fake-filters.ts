import type { MailFilters, SaveMailFiltersInput } from "@hamptermail/shared";
import { failure, type FakeApiState } from "./fake-api.js";

export const noFilters: MailFilters = {
  filters: [],
  autoReply: {
    enabled: false,
    subject: "",
    message: "",
    addresses: [],
    days: 7,
    startsAt: null,
    endsAt: null,
  },
  otherScript: null,
  running: true,
  version: "1",
};

export function respondToFilters(state: FakeApiState, route: string, body: unknown) {
  if (!route.endsWith("/api/my-mailboxes/support/filters")) {
    return undefined;
  }
  if (state.filterProblem) {
    return failure(422, state.filterProblem);
  }
  const current = state.filters ?? noFilters;
  if (route.startsWith("PUT ")) {
    const { filters, autoReply, version, keepOtherScript } = body as SaveMailFiltersInput;
    if (version !== current.version) {
      return failure(409, "CHANGED");
    }
    const otherScript = current.otherScript && { ...current.otherScript, enabled: keepOtherScript };
    const next = String(Number(version) + 1);
    state.filters = { filters, autoReply, otherScript, running: true, version: next };
  }
  return Response.json(state.filters ?? noFilters);
}
