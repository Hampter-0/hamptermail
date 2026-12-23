import type { ChangeFlagsInput, MailFolder, Message, MessageFilter } from "@hamptermail/shared";
import { failure, type FakeApiState } from "./fake-api.js";

const PAGE_SIZE = 2;

export function fakeMessage(overrides: Partial<Message> & { uid: number }): Message {
  return {
    subject: `Message ${String(overrides.uid)}`,
    from: [{ name: "Ada Vos", address: "ada@example.org" }],
    to: [{ name: "", address: "support@example.com" }],
    cc: [],
    date: "2026-12-01T10:00:00.000Z",
    seen: true,
    flagged: false,
    answered: false,
    hasAttachments: false,
    html: null,
    text: "Hello there",
    truncated: false,
    attachments: [],
    ...overrides,
  };
}

function folders(state: FakeApiState): MailFolder[] {
  const unread = state.messages.filter(({ seen }) => !seen).length;
  const base = { depth: 0, selectable: true };
  return [
    { ...base, path: "INBOX", name: "INBOX", role: "inbox", unread },
    { ...base, path: "Sent", name: "Sent", role: "sent", unread: 0 },
  ];
}

function matches(message: Message, filter: MessageFilter, search: string) {
  if (filter === "unread" && message.seen) {
    return false;
  }
  if (filter === "flagged" && !message.flagged) {
    return false;
  }
  return message.subject.includes(search);
}

function listMessages(state: FakeApiState, query: URLSearchParams) {
  const before = Number(query.get("before") ?? Infinity);
  const filter = query.get("filter") as MessageFilter;
  const found = state.messages
    .filter((message) => matches(message, filter, query.get("search") ?? ""))
    .sort((a, b) => b.uid - a.uid);
  const older = found.filter(({ uid }) => uid < before);
  const messages = older.slice(0, PAGE_SIZE);
  let nextBefore = null;
  if (older.length > PAGE_SIZE) {
    nextBefore = messages.at(-1)?.uid ?? null;
  }
  return Response.json({ messages, total: found.length, nextBefore });
}

function respondToMessage(state: FakeApiState, method: string, uid: number, body: unknown) {
  const message = state.messages.find((item) => item.uid === uid);
  if (!message) {
    return failure(404);
  }
  if (method === "PATCH") {
    Object.assign(message, body as ChangeFlagsInput);
    return new Response(null, { status: 204 });
  }
  return Response.json(message);
}

export function respondToMail(state: FakeApiState, route: string, body: unknown) {
  const [method = "", path = ""] = route.split(" ");
  const url = new URL(path, "http://localhost");
  const [, resource, uid] =
    /^\/api\/my-mailboxes\/support\/(folders|messages)\/?(\d+)?$/.exec(url.pathname) ?? [];
  if (!resource) {
    return undefined;
  }
  if (state.mailProblem) {
    return failure(502, state.mailProblem);
  }
  if (resource === "folders") {
    return Response.json(folders(state));
  }
  if (uid) {
    return respondToMessage(state, method, Number(uid), body);
  }
  return listMessages(state, url.searchParams);
}
