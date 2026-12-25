import { scheduledMessage } from "@hamptermail/db";
import type { Mailbox, ScheduledMessage } from "@hamptermail/shared";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createFakeStore, createMailServer } from "../../testing/fake-mail-store.js";
import { SendError } from "../compose/send-error.js";
import type { SendRaw } from "../compose/smtp-sender.js";
import type { StoredDraft } from "../mail/read-draft.js";
import { MailboxUnavailableError } from "../mail/mailbox-unavailable-error.js";
import { draftToSend } from "./draft-to-send.js";

const raw = [
  "From: Support <support@example.com>",
  "To: ada@example.org",
  "Bcc: secret@example.org,\r\n other@example.org",
  "Subject: Offer",
  "Message-ID: <draft@example.com>",
  "Date: Mon, 01 Dec 2025 10:00:00 +0000",
  "X-Hamptermail-Original: %7B%7D",
  "",
  "Bcc: this is just text, é",
].join("\r\n");

const draft: StoredDraft = {
  raw: Buffer.from(raw),
  messageId: "<draft@example.com>",
  recipients: [
    { name: "", address: "ada@example.org" },
    { name: "", address: "secret@example.org" },
  ],
  original: { kind: "reply", folder: "INBOX", uid: 3 },
};

let setup: Awaited<ReturnType<typeof createMailServer>>;
let store: ReturnType<typeof createFakeStore>;
let sendRaw: ReturnType<typeof vi.fn<SendRaw>>;

beforeEach(async () => {
  store = createFakeStore();
  store.readDraft.mockResolvedValue(draft);
  sendRaw = vi.fn<SendRaw>().mockResolvedValue([]);
  setup = await createMailServer({ mailStore: store, sendRaw });
});

afterEach(async () => {
  await setup.server.app.close();
});

function inAnHour() {
  return new Date(Date.now() + 60 * 60_000).toISOString();
}

function schedule(uid = 5, sendAt = inAnHour()) {
  return setup.admin.send("PUT", `${setup.url}/scheduled/${String(uid)}`, { sendAt });
}

function list() {
  return setup.admin.get<ScheduledMessage[]>(`${setup.url}/scheduled`);
}

// Pretends the time has come, and lets the clock look.
async function letTimePass() {
  const past = new Date(Date.now() - 1000);
  await setup.server.db.update(scheduledMessage).set({ nextTryAt: past });
  await setup.server.services.scheduler.run();
}

describe("a draft that goes out later", () => {
  it("hides who is in bcc from the others, and leaves the rest alone", () => {
    const { delivery, copy } = draftToSend(draft.raw, new Date("2026-12-26T08:00:00Z"));
    expect(delivery.toString()).not.toContain("secret@example.org");
    expect(delivery.toString()).not.toContain("other@example.org");
    expect(copy.toString()).toContain("secret@example.org");
    expect(delivery.toString()).toContain("Date: Sat, 26 Dec 2026 08:00:00 +0000");
    expect(delivery.toString()).not.toContain("2025");
    expect(delivery.toString()).not.toMatch(/x-hamptermail/i);
    expect(delivery.toString().endsWith("\r\n\r\nBcc: this is just text, é")).toBe(true);
  });
});

describe("sending later", () => {
  it("waits for its time, and then sends it once", async () => {
    const sendAt = inAnHour();
    expect((await schedule(5, sendAt)).statusCode).toBe(204);
    expect(await list()).toEqual([{ draftUid: 5, sendAt, problem: null }]);
    await setup.server.services.scheduler.run();
    expect(sendRaw).not.toHaveBeenCalled();

    await letTimePass();
    await setup.server.services.scheduler.run();
    expect(sendRaw).toHaveBeenCalledTimes(1);
    expect(sendRaw.mock.calls[0]?.[1]).toEqual(["ada@example.org", "secret@example.org"]);
    expect(store.saveMessage.mock.calls[0]?.[1]).toBe("sent");
    expect(store.removeDraft.mock.calls[0]?.[1]).toBe(5);
    expect(store.markReplied.mock.calls[0]?.[1]).toEqual(draft.original);
    expect(await list()).toEqual([]);
  });

  it("can be cancelled, also by changing or deleting the draft", async () => {
    await schedule();
    expect((await setup.admin.send("DELETE", `${setup.url}/scheduled/5`)).statusCode).toBe(204);
    expect((await setup.admin.send("DELETE", `${setup.url}/scheduled/5`)).statusCode).toBe(404);

    await schedule();
    const changed = { to: [], subject: "Offer", html: "", draftUid: 5 };
    await setup.admin.send("POST", `${setup.url}/drafts`, changed);
    expect(await list()).toEqual([]);

    await schedule();
    // In another mail app, so we only find out when it's time.
    store.readDraft.mockResolvedValue(undefined);
    await letTimePass();
    expect(sendRaw).not.toHaveBeenCalled();
    expect(await list()).toEqual([]);
  });

  it("never sends another draft that got the same number", async () => {
    await schedule();
    store.readDraft.mockResolvedValue({ ...draft, messageId: "<other@example.com>" });
    await letTimePass();
    expect(sendRaw).not.toHaveBeenCalled();
  });

  it("tries again when the mail server is away", async () => {
    await schedule();
    sendRaw.mockRejectedValueOnce(new MailboxUnavailableError("UNREACHABLE"));
    await letTimePass();
    expect(await list()).toMatchObject([{ draftUid: 5, problem: null }]);
    await letTimePass();
    expect(sendRaw).toHaveBeenCalledTimes(2);
    expect(await list()).toEqual([]);
  });

  it("puts a note in the inbox when it can't be sent", async () => {
    await schedule();
    sendRaw.mockRejectedValue(new SendError("REFUSED", "550 No such user"));
    await letTimePass();
    await letTimePass();
    expect(sendRaw).toHaveBeenCalledTimes(1);
    expect(await list()).toMatchObject([{ draftUid: 5, problem: "REFUSED" }]);
    const [, role, note] = store.saveMessage.mock.calls[0] ?? [];
    expect(role).toBe("inbox");
    expect(note?.toString()).toContain("Subject: Not sent: Offer");
  });

  it("doesn't send it twice after a crash", async () => {
    await schedule();
    await setup.server.db.update(scheduledMessage).set({ startedAt: new Date() });
    await setup.server.services.scheduler.start();
    await setup.server.services.scheduler.stop();
    expect(sendRaw).not.toHaveBeenCalled();
    expect(await list()).toMatchObject([{ problem: "UNKNOWN" }]);
  });

  it("checks the time, the draft and your rights", async () => {
    expect((await schedule(5, "2020-01-01T00:00:00.000Z")).statusCode).toBe(400);
    store.readDraft.mockResolvedValueOnce({ ...draft, recipients: [] });
    expect((await schedule()).json()).toMatchObject({ code: "NO_RECIPIENTS" });
    store.readDraft.mockResolvedValueOnce(undefined);
    expect((await schedule()).statusCode).toBe(404);

    await schedule();
    const [mailbox] = await setup.admin.get<Mailbox[]>("/api/mailboxes");
    const access = mailbox?.access.map((entry) => ({ ...entry, canSend: false }));
    await setup.admin.send("PUT", `/api/mailboxes/${setup.mailboxId}/access`, { access });
    expect((await schedule()).statusCode).toBe(403);
    // Also when the right was taken away in the meantime.
    await letTimePass();
    expect(sendRaw).not.toHaveBeenCalled();
    expect(await list()).toMatchObject([{ problem: "NOT_ALLOWED" }]);
  });
});
