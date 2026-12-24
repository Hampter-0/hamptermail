import { mailbox } from "@hamptermail/db";
import type { Domain, Mailbox, ManagedUser, MailLoginFailure } from "@hamptermail/shared";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createClient, type Client } from "../../testing/admin-client.js";
import { createTestServer, testEnv } from "../../testing/test-server.js";
import { createAdmin, jane } from "../../testing/users-fixture.js";
import type { MailCredentials } from "./check-mail-login.js";

const domain = {
  name: "example.com",
  host: "mail.example.com",
  imapPort: 993,
  smtpPort: 587,
  sievePort: 4190,
  verifyCertificate: true,
};
const support = {
  address: "support@example.com",
  displayName: "Support",
  password: "mailbox-password",
};
const allRights = {
  canSend: true,
  canDelete: true,
  canManageFolders: true,
  canManageSettings: true,
};

let server: Awaited<ReturnType<typeof createTestServer>>;
let admin: Client;
let logins: MailCredentials[];
let loginFailure: MailLoginFailure | undefined;

beforeEach(async () => {
  logins = [];
  loginFailure = undefined;
  server = await createTestServer({}, testEnv, {
    checkLogin: (_server, credentials) => {
      logins.push(credentials);
      return Promise.resolve(loginFailure);
    },
  });
  await createAdmin(server);
  admin = await createClient(server.app, jane.email, jane.password);
  await admin.send("POST", "/api/domains", domain);
});

afterEach(async () => {
  await server.app.close();
});

async function linkSupport() {
  await admin.send("POST", "/api/mailboxes", support);
  const [linked] = await admin.get<Mailbox[]>("/api/mailboxes");
  if (!linked) {
    throw new Error("Not linked");
  }
  return linked;
}

describe("mailboxes", () => {
  it("links a mailbox after signing in to it, with access for whoever linked it", async () => {
    const linked = await linkSupport();

    expect(logins).toEqual([{ address: support.address, password: support.password }]);
    expect(linked).toMatchObject({ address: support.address, displayName: "Support" });
    expect(await admin.get("/api/my-mailboxes")).toEqual([
      {
        id: linked.id,
        address: support.address,
        displayName: "Support",
        signature: "",
        rights: allRights,
      },
    ]);
  });

  it("never stores or returns the password itself", async () => {
    await linkSupport();

    const [row] = await server.db.select().from(mailbox);
    expect(row?.encryptedPassword).not.toContain(support.password);
    const list = await admin.send("GET", "/api/mailboxes");
    expect(list.body).not.toContain("assword");
  });

  it("says why a mailbox can't be linked", async () => {
    const other = { ...support, address: "support@other.com" };
    const unknown = await admin.send("POST", "/api/mailboxes", other);
    expect(unknown.json()).toMatchObject({ code: "UNKNOWN_DOMAIN" });

    loginFailure = "WRONG_PASSWORD";
    const wrong = await admin.send("POST", "/api/mailboxes", support);
    expect(wrong.statusCode).toBe(422);
    expect(wrong.json()).toMatchObject({ code: "WRONG_PASSWORD" });

    loginFailure = undefined;
    await linkSupport();
    const again = await admin.send("POST", "/api/mailboxes", support);
    expect(again.json()).toMatchObject({ code: "ALREADY_LINKED" });
  });

  it("only checks the login again when the password changes", async () => {
    const { id } = await linkSupport();

    const rename = { displayName: "Help", password: "" };
    expect((await admin.send("PUT", `/api/mailboxes/${id}`, rename)).statusCode).toBe(204);
    expect(logins).toHaveLength(1);

    loginFailure = "WRONG_PASSWORD";
    const wrong = { displayName: "Help", password: "nope" };
    expect((await admin.send("PUT", `/api/mailboxes/${id}`, wrong)).statusCode).toBe(422);
  });

  it("replaces who has access, skipping users that are gone", async () => {
    const { id } = await linkSupport();
    const [me] = await admin.get<ManagedUser[]>("/api/users");
    const readOnly = {
      canSend: false,
      canDelete: false,
      canManageFolders: false,
      canManageSettings: false,
    };
    const access = [
      { userId: me?.id, ...readOnly },
      { userId: "00000000-0000-4000-8000-000000000009", ...allRights },
    ];

    const saved = await admin.send("PUT", `/api/mailboxes/${id}/access`, { access });

    expect(saved.statusCode).toBe(204);
    expect(await admin.get("/api/my-mailboxes")).toMatchObject([{ id, rights: readOnly }]);
    await admin.send("PUT", `/api/mailboxes/${id}/access`, { access: [] });
    expect(await admin.get("/api/my-mailboxes")).toEqual([]);
  });

  it("unlinks a mailbox, and then its domain can go too", async () => {
    const { id } = await linkSupport();
    const [saved] = await admin.get<Domain[]>("/api/domains");
    expect(saved).toMatchObject({ ...domain, mailboxCount: 1 });
    const domainUrl = `/api/domains/${saved?.id ?? ""}`;

    expect((await admin.send("DELETE", domainUrl)).statusCode).toBe(409);
    expect((await admin.send("DELETE", `/api/mailboxes/${id}`)).statusCode).toBe(204);
    expect((await admin.send("DELETE", domainUrl)).statusCode).toBe(204);
    expect((await admin.send("DELETE", "/api/mailboxes/not-an-id")).statusCode).toBe(404);
  });
});

describe("domains", () => {
  it("changes the mail server but keeps the name", async () => {
    const [saved] = await admin.get<Domain[]>("/api/domains");
    const change = { ...domain, name: "other.com", host: "mx.example.com", imapPort: 143 };

    await admin.send("PUT", `/api/domains/${saved?.id ?? ""}`, change);

    expect(await admin.get("/api/domains")).toMatchObject([
      { name: "example.com", host: "mx.example.com", imapPort: 143 },
    ]);
  });

  it("refuses doubles and things that aren't a domain", async () => {
    expect((await admin.send("POST", "/api/domains", domain)).statusCode).toBe(409);
    for (const name of ["localhost", "https://example.com", "exa mple.com"]) {
      expect((await admin.send("POST", "/api/domains", { ...domain, name })).statusCode).toBe(400);
    }
  });
});
