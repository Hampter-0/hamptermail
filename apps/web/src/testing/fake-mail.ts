import type { ChangeFlagsInput, Message, MessageFilter, MoveTarget } from "@hamptermail/shared";
import { failure, type FakeApiState } from "./fake-api.js";
import { respondToCompose, send } from "./fake-compose.js";
import { respondToSchedule } from "./fake-schedule.js";
import { foldersOf, respondToFolders } from "./fake-folders.js";

const PAGE_SIZE = 2;

interface UidsInput {
  uids: number[];
}

export function fakeMessage(overrides: Partial<Message> & { uid: number }): Message {
  return {
    subject: `Message ${String(overrides.uid)}`,
    from: [{ name: "Ada Vos", address: "ada@example.org" }],
    to: [{ name: "", address: "support@example.com" }],
    cc: [],
    bcc: [],
    replyTo: [],
    messageId: null,
    inReplyTo: null,
    references: [],
    original: null,
    date: "2026-12-01T10:00:00.000Z",
    seen: true,
    flagged: false,
    answered: false,
    hasAttachments: false,
    html: null,
    text: "Hello there",
    truncated: false,
    attachments: [],
    warnings: [],
    unsubscribe: null,
    invitation: null,
    ...overrides,
  };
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

// Good enough for tests: everything with the same first reference.
function conversationOf({ uid, references }: Message, group: boolean) {
  if (group && references[0]) {
    return Number(references[0]);
  }
  return uid;
}

function listMessages(state: FakeApiState, query: URLSearchParams) {
  const skip = Number(query.get("skip") ?? 0);
  const filter = query.get("filter") as MessageFilter;
  const found = state.messages
    .filter((message) => matches(message, filter, query.get("search") ?? ""))
    .sort((a, b) => b.uid - a.uid);
  const roots = found.map((message) => conversationOf(message, query.get("group") === "true"));
  const ids = [...new Set(roots)];
  const end = skip + PAGE_SIZE;
  const messages = ids
    .slice(skip, end)
    .flatMap((id) => found.filter((_message, index) => roots[index] === id))
    .map((message) => ({ ...message, conversation: roots[found.indexOf(message)] }));
  return Response.json({ messages, total: ids.length, hasMore: ids.length > end });
}

function searchMessages(state: FakeApiState, query: URLSearchParams) {
  const filter = query.get("filter") as MessageFilter;
  const found = [
    ...state.messages.map((message) => ({ ...message, folder: "INBOX" })),
    ...state.elsewhere,
  ].filter((message) => matches(message, filter, query.get("search") ?? ""));
  return Response.json({ messages: found, total: found.length, hasMore: false });
}

function changeFlags(state: FakeApiState, { uids, ...flags }: ChangeFlagsInput & UidsInput) {
  for (const message of state.messages.filter(({ uid }) => uids.includes(uid))) {
    Object.assign(message, flags);
  }
  return new Response(null, { status: 204 });
}

function takeOut(state: FakeApiState, uids: number[]) {
  const gone = state.messages.filter(({ uid }) => uids.includes(uid));
  state.messages = state.messages.filter(({ uid }) => !uids.includes(uid));
  return gone;
}

function moveMessages(state: FakeApiState, { uids, target }: UidsInput & { target: MoveTarget }) {
  state.lastTarget = target;
  if ("folder" in target && target.folder === "INBOX") {
    state.messages.push(...state.moved);
    state.moved = [];
    return Response.json({ folder: "INBOX", uids });
  }
  state.moved = takeOut(state, uids);
  return Response.json({ folder: "Elsewhere", uids });
}

function respondToAction(state: FakeApiState, action: string, body: unknown) {
  if (action === "PATCH /messages") {
    return changeFlags(state, body as UidsInput);
  }
  if (action === "POST /messages/move") {
    return moveMessages(state, body as UidsInput & { target: MoveTarget });
  }
  if (/^POST \/messages\/\d+\/unsubscribe$/.test(action)) {
    return new Response(null, { status: 204 });
  }
  if (/^POST \/messages\/\d+\/invitation$/.test(action)) {
    if (state.sendProblem) {
      return failure(502, state.sendProblem);
    }
    return new Response(null, { status: 204 });
  }
  if (action === "POST /messages/delete-forever") {
    takeOut(state, (body as UidsInput).uids);
    return new Response(null, { status: 204 });
  }
  return undefined;
}

function respondToRead(state: FakeApiState, path: string, query: URLSearchParams) {
  if (path === "/folders") {
    return Response.json(foldersOf(state));
  }
  if (path === "/messages") {
    return listMessages(state, query);
  }
  if (path === "/scheduled") {
    return Response.json(state.scheduled);
  }
  if (path.startsWith("/held/")) {
    return send(state, state.held);
  }
  if (path === "/search") {
    return searchMessages(state, query);
  }
  if (path.endsWith("/conversation")) {
    return Response.json(state.conversation);
  }
  const folder = query.get("folder");
  const others = state.elsewhere.filter((message) => message.folder === folder);
  const message = [...others, ...state.messages].find(
    ({ uid }) => path === `/messages/${String(uid)}`,
  );
  if (!message) {
    return failure(404);
  }
  return Response.json(message);
}

function allInboxes(state: FakeApiState, query: URLSearchParams) {
  const own = state.messages.map((message) => ({ ...message, mailboxId: "support" }));
  const messages = [...own, ...state.otherInboxes.messages]
    .filter(({ seen }) => query.get("filter") !== "unread" || !seen)
    .sort((a, b) => b.date.localeCompare(a.date));
  return Response.json({ messages, hasMore: false, failed: state.otherInboxes.failed });
}

export function respondToMail(state: FakeApiState, route: string, body: unknown) {
  const [method = "", address = ""] = route.split(" ");
  const url = new URL(address, "http://localhost");
  if (method === "GET" && url.pathname === "/api/inbox") {
    return allInboxes(state, url.searchParams);
  }
  const base = "/api/my-mailboxes/support";
  if (!url.pathname.startsWith(`${base}/`)) {
    return undefined;
  }
  if (state.mailProblem) {
    return failure(422, state.mailProblem);
  }
  const path = url.pathname.slice(base.length);
  if (method === "GET") {
    return respondToRead(state, path, url.searchParams);
  }
  const action = `${method} ${path}`;
  const folder = url.searchParams.get("folder") ?? "";
  return (
    respondToFolders(state, action, folder, body) ??
    respondToSchedule(state, action, body) ??
    respondToCompose(state, action, body) ??
    respondToAction(state, action, body)
  );
}
