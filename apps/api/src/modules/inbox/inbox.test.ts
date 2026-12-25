import type { InboxPage, Mailbox } from "@hamptermail/shared";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createFakeStore, createMailServer, summary } from "../../testing/fake-mail-store.js";
import { MailboxUnavailableError } from "../mail/mailbox-unavailable-error.js";

let setup: Awaited<ReturnType<typeof createMailServer>>;
let store: ReturnType<typeof createFakeStore>;
let billing: string;
let support: string;

beforeEach(async () => {
  store = createFakeStore();
  setup = await createMailServer({ mailStore: store });
  const { admin } = setup;
  await admin.send("POST", "/api/mailboxes", {
    address: "billing@example.com",
    displayName: "Billing",
    password: "mailbox-password",
  });
  const mailboxes = await admin.get<Mailbox[]>("/api/mailboxes");
  billing = mailboxes.find(({ displayName }) => displayName === "Billing")?.id ?? "";
  support = setup.mailboxId;
});

afterEach(async () => {
  await setup.server.app.close();
});

function page(dates: string[], hasMore = false) {
  const messages = dates.map((date, index) => {
    return { ...summary, uid: index + 1, conversation: index + 1, date };
  });
  return { messages, total: messages.length, hasMore };
}

describe("all inboxes", () => {
  it("puts the newest of every mailbox on top", async () => {
    store.listMessages.mockImplementation(({ id }) => {
      if (id === billing) {
        return Promise.resolve(page(["2026-12-03", "2026-12-01"]));
      }
      return Promise.resolve(page(["2026-12-02"], true));
    });

    const inbox = await setup.admin.get<InboxPage>("/api/inbox?filter=unread");
    expect(inbox.messages.map(({ mailboxId, uid }) => [mailboxId, uid])).toEqual([
      [billing, 1],
      [support, 1],
      [billing, 2],
    ]);
    expect(inbox).toMatchObject({ hasMore: true, failed: [] });
    expect(store.listMessages.mock.calls[0]?.[1]).toMatchObject({
      folder: "INBOX",
      filter: "unread",
    });
  });

  it("goes on where every mailbox was", async () => {
    await setup.admin.get(`/api/inbox?skip=${billing}:12,${support}:3`);
    const skips = store.listMessages.mock.calls.map(([{ id }, { skip }]) => [id, skip]);
    expect(skips).toEqual(
      expect.arrayContaining([
        [billing, 12],
        [support, 3],
      ]),
    );
    const wrong = await setup.admin.send("GET", "/api/inbox?skip=x");
    expect(wrong.statusCode).toBe(400);
  });

  it("still shows the others when one doesn't work", async () => {
    store.listMessages.mockImplementation(({ id }) => {
      if (id === billing) {
        return Promise.reject(new MailboxUnavailableError("UNREACHABLE"));
      }
      return Promise.resolve(page(["2026-12-02"]));
    });
    const inbox = await setup.admin.get<InboxPage>("/api/inbox");
    expect(inbox.messages).toHaveLength(1);
    expect(inbox.failed).toEqual([{ mailboxId: billing, reason: "UNREACHABLE" }]);
  });

  it("only has mailboxes that are shared with you", async () => {
    await setup.admin.send("PUT", `/api/mailboxes/${billing}/access`, { access: [] });
    await setup.admin.get("/api/inbox");
    expect(store.listMessages.mock.calls.map(([{ id }]) => id)).toEqual([support]);
    expect((await setup.server.app.inject("/api/inbox")).statusCode).toBe(401);
  });
});
