import type {
  CreateAccountInput,
  LinkMailboxInput,
  ManagedUser,
  MailboxAccess,
  SaveDomainInput,
} from "@hamptermail/shared";
import { failure, testPassword, type FakeApiState } from "./fake-api.js";

export const testInviteUrl = "http://localhost/reset-password?token=invite";

const noContent = () => new Response(null, { status: 204 });

function myMailboxes(state: FakeApiState) {
  return state.mailboxes.map(({ id, address, displayName }) => ({
    id,
    address,
    displayName,
    signature: state.signature,
    rights: {
      canSend: state.canSend,
      canDelete: state.canDelete,
      canManageFolders: state.canManageFolders,
      canManageSettings: state.canManageSettings,
    },
  }));
}

function linkMailbox(state: FakeApiState, input: LinkMailboxInput) {
  if (input.password !== testPassword) {
    return failure(422, "WRONG_PASSWORD");
  }
  state.mailboxes.push({
    id: "support",
    address: input.address,
    displayName: input.displayName,
    access: [],
  });
  return noContent();
}

function createAccount(state: FakeApiState, input: CreateAccountInput) {
  if (state.serverAccounts.addresses.includes(input.address)) {
    return failure(422, "ACCOUNT_EXISTS");
  }
  state.serverAccounts.addresses.push(input.address);
  return linkMailbox(state, input);
}

function deleteAccount(state: FakeApiState) {
  if (state.serverAccounts.addresses.length === 1) {
    return failure(422, "LAST_ACCOUNT");
  }
  state.mailboxes = [];
  return noContent();
}

function inviteUser(state: FakeApiState, input: Pick<ManagedUser, "name" | "email" | "role">) {
  const id = "00000000-0000-4000-8000-000000000002";
  state.users.push({ ...input, id, twoFactorEnabled: false, pending: true });
  return Response.json({ url: testInviteUrl }, { status: 201 });
}

function setAccess(state: FakeApiState, access: MailboxAccess[]) {
  for (const mailbox of state.mailboxes) {
    mailbox.access = access;
  }
  return noContent();
}

function updateStatus(state: FakeApiState) {
  return Response.json({
    current: "0.14.0",
    newer: state.newerVersion ?? null,
    checkedAt: "2025-12-01T10:00:00.000Z",
    isAutomatic: true,
    canEmail: true,
  });
}

export function respondToAdmin(state: FakeApiState, route: string, body: unknown) {
  const routes: Record<string, (() => Response) | undefined> = {
    "GET /api/my-mailboxes": () => Response.json(myMailboxes(state)),
    "GET /api/mailboxes": () => Response.json(state.mailboxes),
    "GET /api/users": () => Response.json(state.users),
    "GET /api/domains": () => Response.json(state.domains),
    "POST /api/domains": () => {
      state.domains.push({ ...(body as SaveDomainInput), id: "domain", mailboxCount: 0 });
      return noContent();
    },
    "DELETE /api/domains/domain": () => failure(409),
    "POST /api/mailboxes": () => linkMailbox(state, body as LinkMailboxInput),
    "PUT /api/mailboxes/support/access": () =>
      setAccess(state, (body as { access: MailboxAccess[] }).access),
    "DELETE /api/mailboxes/support": () => {
      state.mailboxes = [];
      return noContent();
    },
    "GET /api/server-accounts": () => Response.json(state.serverAccounts),
    "POST /api/server-accounts": () => createAccount(state, body as CreateAccountInput),
    "PUT /api/mailboxes/support": noContent,
    "PUT /api/mailboxes/support/server-password": noContent,
    "DELETE /api/mailboxes/support/server-account": () => deleteAccount(state),
    "GET /api/updates": () => updateStatus(state),
    "POST /api/updates/check": () => updateStatus(state),
    "POST /api/users": () => inviteUser(state, body as ManagedUser),
  };
  return routes[route]?.();
}
