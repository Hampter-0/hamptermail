import type {
  Account,
  ChangePreferencesInput,
  Contact,
  ConversationMessage,
  InboxPage,
  Domain,
  Mailbox,
  MailFilters,
  ManagedUser,
  Message,
  MoveTarget,
  OutgoingMessage,
  Role,
  ServerAccounts,
  SessionUser,
  Suggestion,
  Template,
} from "@hamptermail/shared";
import { preferencesSchema } from "@hamptermail/shared";
import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { fireEvent, render, screen } from "@testing-library/react";
import { vi } from "vitest";
import { clearSessionCache } from "../features/auth/session.api.js";
import { clearSetupStatusCache } from "../features/setup/setup.api.js";
import { createAppRouter } from "../router.js";
import { respondToAccount, sessionBody, signIn } from "./fake-account.js";
import { respondToAdmin } from "./fake-admin.js";
import { respondToContacts } from "./fake-contacts.js";
import { FakeEventSource } from "./fake-event-source.js";
import { respondToFilters } from "./fake-filters.js";
import { waitForHeld } from "./fake-compose.js";
import { respondToMail } from "./fake-mail.js";
import { respondToSecurity } from "./fake-security.js";
import { respondToWriting } from "./fake-writing.js";

export const testPassword = "correct-horse-battery";

export const testUser: SessionUser = {
  id: "00000000-0000-4000-8000-000000000001",
  name: "Jane Doe",
  email: "jane@example.com",
  role: "admin",
  twoFactorEnabled: false,
};

export interface FakeApiState {
  setupRequired: boolean;
  signedIn: boolean;
  twoFactorEnabled: boolean;
  twoFactorMethod: Account["twoFactorMethod"];
  canEmail: boolean;
  codesSent: number;
  user: Partial<SessionUser>;
  passkeys: { id: string; name: string; createdAt: string }[];
  role: Role;
  users: ManagedUser[];
  domains: Domain[];
  mailboxes: Mailbox[];
  serverAccounts: ServerAccounts;
  messages: Message[];
  // What the other mailboxes have.
  otherInboxes: Omit<InboxPage, "hasMore">;
  // Only a search in all folders finds these.
  elsewhere: (Message & { folder: string })[];
  // The others in the conversation of whatever you open.
  conversation: ConversationMessage[];
  // What was moved out of the folder, and where to.
  moved: Message[];
  canDelete: boolean;
  canSend: boolean;
  canManageFolders: boolean;
  canManageSettings: boolean;
  signature: string;
  templates: Template[];
  // The ones people made themselves.
  folders: string[];
  preferences: ChangePreferencesInput;
  filters?: MailFilters;
  preferenceProblem?: boolean;
  filterProblem?: string;
  contacts: Contact[];
  suggestions: Suggestion[];
  sent: OutgoingMessage[];
  drafts: OutgoingMessage[];
  removedDraft?: string;
  sendProblem?: string;
  // Keeps a message waiting until someone takes it back.
  holdsMail?: boolean;
  held?: unknown;
  takeBack?: () => void;
  lastTarget?: MoveTarget;
  mailProblem?: string;
  requests: { route: string; body: unknown }[];
}

function parseBody(init: RequestInit) {
  if (typeof init.body !== "string") {
    return undefined;
  }
  return JSON.parse(init.body) as unknown;
}

export function failure(status: number, code?: string) {
  return Response.json({ message: "Nope", code }, { status });
}

function resetPassword(body: unknown) {
  if ((body as { token: string }).token !== "valid-token") {
    return failure(400);
  }
  return Response.json({ status: true });
}

function changePreferences(state: FakeApiState, body: unknown) {
  if (state.preferenceProblem) {
    return failure(500);
  }
  state.preferences = { ...state.preferences, ...(body as ChangePreferencesInput) };
  return new Response(null, { status: 204 });
}

function respond(state: FakeApiState, route: string, body: unknown) {
  const special =
    respondToAccount(state, route, body) ??
    respondToSecurity(state, route, body) ??
    respondToAdmin(state, route, body) ??
    respondToContacts(state, route, body) ??
    respondToWriting(state, route, body) ??
    respondToFilters(state, route, body) ??
    respondToMail(state, route, body);
  if (special) {
    return special;
  }
  const routes: Record<string, (() => Response) | undefined> = {
    "GET /api/setup": () => Response.json({ required: state.setupRequired }),
    "POST /api/setup/verify": () => new Response(null, { status: 204 }),
    "POST /api/setup": () => {
      state.setupRequired = false;
      return new Response(null, { status: 201 });
    },
    "GET /api/preferences": () => Response.json(preferencesSchema.parse(state.preferences)),
    "PATCH /api/preferences": () => changePreferences(state, body),
    "GET /api/auth/get-session": () => Response.json(sessionBody(state)),
    "POST /api/auth/sign-in/email": () => signIn(state, body),
    "POST /api/auth/sign-out": () => {
      state.signedIn = false;
      return Response.json({ success: true });
    },
    "POST /api/auth/request-password-reset": () => Response.json({ status: true }),
    "POST /api/auth/reset-password": () => resetPassword(body),
  };
  return routes[route]?.() ?? failure(404);
}

// Replaces fetch with a tiny in-memory API and forgets what earlier tests cached.
export function installFakeApi(initial: Partial<FakeApiState> = {}) {
  const state: FakeApiState = {
    setupRequired: false,
    signedIn: true,
    twoFactorEnabled: false,
    twoFactorMethod: "app",
    canEmail: true,
    codesSent: 0,
    user: {},
    passkeys: [],
    role: "admin",
    users: [{ ...testUser, pending: false }],
    domains: [],
    mailboxes: [],
    serverAccounts: { status: "off", addresses: [] },
    messages: [],
    otherInboxes: { messages: [], failed: [] },
    elsewhere: [],
    conversation: [],
    moved: [],
    canDelete: true,
    canSend: true,
    canManageFolders: true,
    canManageSettings: true,
    signature: "",
    templates: [],
    folders: ["Clients"],
    preferences: {},
    contacts: [],
    suggestions: [],
    sent: [],
    drafts: [],
    requests: [],
    ...initial,
  };
  FakeEventSource.opened = [];
  vi.stubGlobal("EventSource", FakeEventSource);
  localStorage.clear();
  clearSessionCache();
  clearSetupStatusCache();
  vi.stubGlobal("fetch", (path: string, init: RequestInit = {}) => {
    const route = `${init.method ?? "GET"} ${path}`;
    const body = parseBody(init);
    state.requests.push({ route, body });
    return waitForHeld(state, route) ?? Promise.resolve(respond(state, route, body));
  });
  return state;
}

export function renderApp(path: string) {
  const router = createAppRouter(createMemoryHistory({ initialEntries: [path] }));
  render(<RouterProvider router={router} />);
  return router;
}

export function fill(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

export function clickButton(name: string) {
  fireEvent.click(screen.getByRole("button", { name }));
}

// Routes are loaded on demand, which can take a while on a busy machine.
export const slow = { timeout: 10_000 };
