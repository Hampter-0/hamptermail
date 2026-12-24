import { Readable } from "node:stream";
import type { Mailbox, Upload } from "@hamptermail/shared";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Client } from "../../testing/admin-client.js";
import { createFakeStore, createMailServer } from "../../testing/fake-mail-store.js";
import { SendError } from "./send-error.js";
import type { SendRaw } from "./smtp-sender.js";

let setup: Awaited<ReturnType<typeof createMailServer>>;
let store: ReturnType<typeof createFakeStore>;
let sendRaw: ReturnType<typeof vi.fn<SendRaw>>;
let admin: Client;
let url: string;

const message = {
  to: [{ name: "Ada", address: "ada@example.org" }],
  bcc: [{ name: "", address: "secret@example.org" }],
  subject: "Hello",
  html: "<p>Hi <strong>Ada</strong></p>",
};

beforeEach(async () => {
  store = createFakeStore();
  sendRaw = vi.fn<SendRaw>().mockResolvedValue([]);
  setup = await createMailServer({ mailStore: store, sendRaw });
  ({ admin, url } = setup);
});

afterEach(async () => {
  await setup.server.app.close();
});

async function upload(name: string, content: string, type = "text/plain") {
  const response = await admin.send("POST", `${url}/uploads`, Buffer.from(content), {
    "content-type": "application/octet-stream",
    "x-file-name": encodeURIComponent(name),
    "x-file-type": type,
  });
  return response.json<Upload>();
}

function sentMail() {
  return sendRaw.mock.calls[0]?.[2].toString() ?? "";
}

function savedMail() {
  return store.saveMessage.mock.calls[0]?.[2].toString() ?? "";
}

describe("sending mail", () => {
  it("sends from the mailbox and keeps a copy", async () => {
    const response = await admin.send("POST", `${url}/send`, message);

    expect(response.json()).toEqual({ rejected: [], savedToSent: true });
    const [account, to] = sendRaw.mock.calls[0] ?? [];
    expect(account?.server.smtpPort).toBe(587);
    expect(to).toEqual(["ada@example.org", "secret@example.org"]);
    expect(sentMail()).toContain("From: Support <support@example.com>");
    expect(sentMail()).toContain("Hi Ada");
    expect(store.saveMessage.mock.calls[0]?.[1]).toBe("sent");
  });

  it("only shows bcc in your own copy", async () => {
    await admin.send("POST", `${url}/send`, message);

    expect(sentMail()).not.toContain("secret@example.org");
    expect(savedMail()).toContain("Bcc: secret@example.org");
    const id = /^Message-ID: .*$/m;
    expect(id.exec(sentMail())?.[0]).toBe(id.exec(savedMail())?.[0]);
  });

  it("keeps a reply in its conversation and cleans up", async () => {
    const original = { kind: "reply", folder: "INBOX", uid: 7 };
    await admin.send("POST", `${url}/send`, {
      ...message,
      inReplyTo: "<b@example.org>",
      references: ["<a@example.org>", "<b@example.org>"],
      original,
      draftUid: 5,
    });

    expect(sentMail()).toContain("In-Reply-To: <b@example.org>");
    expect(sentMail()).toContain("References: <a@example.org> <b@example.org>");
    expect(sentMail()).not.toMatch(/x-hamptermail/i);
    expect(store.markReplied.mock.calls[0]?.[1]).toEqual(original);
    expect(store.removeDraft.mock.calls[0]?.[1]).toBe(5);
  });

  it("doesn't call it a failure when only the copy fails", async () => {
    store.saveMessage.mockRejectedValue(new Error("Sent is full"));

    const response = await admin.send("POST", `${url}/send`, { ...message, draftUid: 5 });

    expect(response.json()).toEqual({ rejected: [], savedToSent: false });
  });

  it("says why the mail server refused it, and leaves the draft alone", async () => {
    sendRaw.mockRejectedValue(new SendError("REFUSED", "550 No such user"));

    const response = await admin.send("POST", `${url}/send`, { ...message, draftUid: 5 });

    expect(response.statusCode).toBe(422);
    expect(response.json()).toEqual({ message: "550 No such user", code: "REFUSED" });
    expect(store.saveMessage).not.toHaveBeenCalled();
    expect(store.removeDraft).not.toHaveBeenCalled();
  });

  it("refuses messages without recipients and odd addresses", async () => {
    const bad = [
      { ...message, to: [], bcc: [] },
      { ...message, to: [{ name: "", address: "ada@example.org\r\nBcc: x@example.org" }] },
      { ...message, inReplyTo: "<a@b>\r\nX-Evil: 1" },
    ];
    for (const body of bad) {
      expect((await admin.send("POST", `${url}/send`, body)).statusCode).toBe(400);
    }
    expect(sendRaw).not.toHaveBeenCalled();
  });

  it("needs the right to send", async () => {
    const [mailbox] = await admin.get<Mailbox[]>("/api/mailboxes");
    const access = mailbox?.access.map((entry) => ({ ...entry, canSend: false }));
    await admin.send("PUT", `/api/mailboxes/${setup.mailboxId}/access`, { access });

    expect((await admin.send("POST", `${url}/send`, message)).statusCode).toBe(403);
    expect((await admin.send("POST", `${url}/drafts`, message)).statusCode).toBe(403);
    expect((await admin.send("DELETE", `${url}/drafts/5`)).statusCode).toBe(403);
    expect(await upload("a.txt", "a")).not.toHaveProperty("id");
    expect(sendRaw).not.toHaveBeenCalled();
  });
});

describe("attachments", () => {
  it("adds uploads, and puts images from the text in the message", async () => {
    const notes = await upload("notités.txt", "just notes");
    const logo = await upload("logo.png", "image bytes", "image/png");
    expect(notes).toMatchObject({ name: "notités.txt", type: "text/plain", size: 10 });

    await admin.send("POST", `${url}/send`, {
      ...message,
      html: `<p>Look</p><img src="${url}/uploads/${logo.id}">`,
      uploadIds: [notes.id, logo.id],
    });

    expect(sentMail()).toContain(`cid:${logo.id}@hamptermail`);
    expect(sentMail()).toContain(`Content-ID: <${logo.id}@hamptermail>`);
    expect(sentMail()).not.toContain("/api/my-mailboxes");
    expect(sentMail()).toContain(Buffer.from("just notes").toString("base64"));
  });

  it("says when an upload is gone", async () => {
    const uploadIds = ["00000000-0000-4000-8000-000000000009"];
    const response = await admin.send("POST", `${url}/send`, { ...message, uploadIds });

    expect(response.statusCode).toBe(422);
    expect(response.json()).toMatchObject({ code: "UPLOAD_GONE" });
  });

  it("copies attachments of another message", async () => {
    store.readAttachment.mockResolvedValue({
      name: "offer.pdf",
      type: "application/pdf",
      content: Readable.from([Buffer.from("%PDF")]),
    });

    const response = await admin.send("POST", `${url}/uploads/copy?folder=Sent`, {
      uid: 7,
      parts: ["2"],
    });

    const [copy] = response.json<Upload[]>();
    expect(copy).toMatchObject({ name: "offer.pdf", size: 4 });
    expect(store.readAttachment.mock.calls[0]?.[1]).toEqual({ folder: "Sent", uid: 7, part: "2" });
    const file = await admin.send("GET", `${url}/uploads/${copy?.id ?? ""}`);
    expect(file.body).toBe("%PDF");
    expect(file.headers["content-type"]).toBe("application/octet-stream");
  });
});

describe("drafts", () => {
  it("saves the new version before it removes the old one", async () => {
    const response = await admin.send("POST", `${url}/drafts`, {
      subject: "",
      html: "",
      original: { kind: "forward", folder: "Cliënts", uid: 7 },
      draftUid: 5,
    });

    expect(response.json()).toEqual({ draftUid: 12 });
    expect(store.saveMessage.mock.calls[0]?.[1]).toBe("drafts");
    expect(store.saveMessage.mock.calls[0]?.[3]).toEqual(["\\Draft", "\\Seen"]);
    expect(savedMail()).toMatch(/^X-Hamptermail-Original:/im);
    expect(store.removeDraft.mock.invocationCallOrder[0]).toBeGreaterThan(
      store.saveMessage.mock.invocationCallOrder[0] ?? Infinity,
    );
    expect(sendRaw).not.toHaveBeenCalled();
  });

  it("keeps the old version when saving fails", async () => {
    store.saveMessage.mockRejectedValue(new Error("Full"));

    const response = await admin.send("POST", `${url}/drafts`, {
      subject: "",
      html: "",
      draftUid: 5,
    });

    expect(response.statusCode).toBe(500);
    expect(store.removeDraft).not.toHaveBeenCalled();
  });
});
