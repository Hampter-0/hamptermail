import { Readable } from "node:stream";
import type { Mailbox, Message } from "@hamptermail/shared";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createClient, type Client } from "../../testing/admin-client.js";
import { createTestServer, testEnv } from "../../testing/test-server.js";
import { createAdmin, jane } from "../../testing/users-fixture.js";
import type { MailStore } from "./mail-store.js";
import { MailboxUnavailableError } from "./mailbox-unavailable-error.js";

const domain = {
  name: "example.com",
  host: "mail.example.com",
  imapPort: 993,
  smtpPort: 587,
  verifyCertificate: true,
};
const summary = {
  uid: 7,
  subject: "Hello",
  from: [{ name: "Ada", address: "ada@example.org" }],
  to: [],
  date: "2026-12-01T10:00:00.000Z",
  seen: false,
  flagged: false,
  answered: false,
  hasAttachments: false,
};

function createFakeStore() {
  return {
    listFolders: vi.fn<MailStore["listFolders"]>().mockResolvedValue([]),
    listMessages: vi
      .fn<MailStore["listMessages"]>()
      .mockResolvedValue({ messages: [summary], total: 1, hasMore: false }),
    readMessage: vi.fn<MailStore["readMessage"]>().mockResolvedValue(undefined),
    readAttachment: vi.fn<MailStore["readAttachment"]>().mockResolvedValue(undefined),
    changeFlags: vi.fn<MailStore["changeFlags"]>().mockResolvedValue(true),
    moveMessages: vi
      .fn<MailStore["moveMessages"]>()
      .mockResolvedValue({ folder: "Trash", uids: [3] }),
    deleteForever: vi.fn<MailStore["deleteForever"]>().mockResolvedValue(true),
    close: vi.fn<MailStore["close"]>(),
  };
}

let server: Awaited<ReturnType<typeof createTestServer>>;
let store: ReturnType<typeof createFakeStore>;
let admin: Client;
let mailboxId: string;
let url: string;

beforeEach(async () => {
  store = createFakeStore();
  server = await createTestServer({}, testEnv, {
    checkLogin: () => Promise.resolve(undefined),
    mailStore: store,
  });
  await createAdmin(server);
  admin = await createClient(server.app, jane.email, jane.password);
  await admin.send("POST", "/api/domains", domain);
  await admin.send("POST", "/api/mailboxes", {
    address: "support@example.com",
    displayName: "Support",
    password: "mailbox-password",
  });
  const [mailbox] = await admin.get<Mailbox[]>("/api/mailboxes");
  mailboxId = mailbox?.id ?? "";
  url = `/api/my-mailboxes/${mailboxId}`;
});

afterEach(async () => {
  await server.app.close();
});

describe("reading mail", () => {
  it("signs in to the mail server with the saved password", async () => {
    expect(await admin.get(`${url}/messages`)).toMatchObject({ messages: [summary], total: 1 });

    const [account, query] = store.listMessages.mock.calls[0] ?? [];
    expect(account).toMatchObject({
      id: mailboxId,
      server: { host: "mail.example.com", imapPort: 993 },
      credentials: { address: "support@example.com", password: "mailbox-password" },
    });
    expect(query).toEqual({ folder: "INBOX", search: "", filter: "all", skip: 0 });
  });

  it("hides mailboxes that aren't shared with you, even from an admin", async () => {
    await admin.send("PUT", `/api/mailboxes/${mailboxId}/access`, { access: [] });

    for (const path of ["folders", "messages", "messages/7", "messages/7/attachments/2"]) {
      expect((await admin.send("GET", `${url}/${path}`)).statusCode).toBe(404);
    }
    const change = await admin.send("PATCH", `${url}/messages`, { uids: [7], seen: true });
    expect(change.statusCode).toBe(404);
    expect((await server.app.inject(`${url}/messages`)).statusCode).toBe(401);
    expect(store.listMessages).not.toHaveBeenCalled();
    expect(store.changeFlags).not.toHaveBeenCalled();
  });

  it("returns a message with working image links", async () => {
    store.readMessage.mockResolvedValue({
      summary,
      cc: [],
      content: [{ type: "text/html", text: '<img src="cid:logo">' }],
      attachments: [{ part: "2", name: "logo.png", type: "image/png", size: 9, contentId: "logo" }],
      truncated: false,
    });

    const message = await admin.get<Message>(`${url}/messages/7?folder=Clients%2FAcme`);

    expect(message.html).toBe(`<img src="${url}/messages/7/attachments/2?folder=Clients%2FAcme">`);
    expect(message.attachments).toEqual([]);
  });

  it("never lets an attachment run in the browser", async () => {
    store.readAttachment.mockResolvedValue({
      name: "é'page.html",
      type: "text/html",
      content: Readable.from(["<script>"]),
    });

    const file = await admin.send("GET", `${url}/messages/7/attachments/1.2`);

    expect(file.body).toBe("<script>");
    expect(file.headers).toMatchObject({
      "content-type": "application/octet-stream",
      "content-disposition": "attachment; filename*=UTF-8''%C3%A9%27page.html",
      "content-security-policy": "sandbox; default-src 'none'",
      "x-content-type-options": "nosniff",
    });
  });

  it("changes flags", async () => {
    const response = await admin.send("PATCH", `${url}/messages?folder=Sent`, {
      uids: [7, 8],
      seen: true,
    });

    expect(response.statusCode).toBe(204);
    expect(store.changeFlags.mock.calls[0]?.slice(1)).toEqual(["Sent", [7, 8], { seen: true }]);
  });

  it("moves messages, and says where they went", async () => {
    const body = { uids: [7], target: { role: "trash" } };
    const response = await admin.send("POST", `${url}/messages/move?folder=Sent`, body);

    expect(response.json()).toEqual({ folder: "Trash", uids: [3] });
    expect(store.moveMessages.mock.calls[0]?.slice(1)).toEqual(["Sent", [7], body.target]);
  });

  it("only lets people with the right to delete move or delete messages", async () => {
    const [mailbox] = await admin.get<Mailbox[]>("/api/mailboxes");
    const access = mailbox?.access.map((entry) => ({ ...entry, canDelete: false }));
    await admin.send("PUT", `/api/mailboxes/${mailboxId}/access`, { access });

    const target = { role: "trash" };
    const move = await admin.send("POST", `${url}/messages/move`, { uids: [7], target });
    const remove = await admin.send("POST", `${url}/messages/delete-forever`, { uids: [7] });

    expect([move.statusCode, remove.statusCode]).toEqual([403, 403]);
    expect(store.moveMessages).not.toHaveBeenCalled();
    expect(store.deleteForever).not.toHaveBeenCalled();
    expect((await admin.send("GET", `${url}/messages`)).statusCode).toBe(200);
  });

  it("refuses to change nothing or odd message numbers", async () => {
    for (const uids of [[], [0], ["1:*"], undefined]) {
      const response = await admin.send("PATCH", `${url}/messages`, { uids, seen: true });
      expect(response.statusCode).toBe(400);
    }
    const noTarget = await admin.send("POST", `${url}/messages/move`, { uids: [7] });
    expect(noTarget.statusCode).toBe(400);
  });

  it("says why the mail server can't be reached", async () => {
    store.listFolders.mockRejectedValue(new MailboxUnavailableError("UNREACHABLE"));

    const response = await admin.send("GET", `${url}/folders`);

    expect(response.statusCode).toBe(502);
    expect(response.json()).toMatchObject({ code: "UNREACHABLE" });
  });

  it("refuses odd message and part numbers", async () => {
    for (const path of ["messages/1:*", "messages/0", "messages/7/attachments/1.mime"]) {
      expect((await admin.send("GET", `${url}/${path}`)).statusCode).toBe(400);
    }
  });
});
