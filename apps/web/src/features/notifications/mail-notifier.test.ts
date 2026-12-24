import type { MessageSummary, MyMailbox } from "@hamptermail/shared";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeMessage } from "../../testing/fake-mail.js";
import type { BrowserNotification } from "./browser-notifications.js";
import { createMailNotifier } from "./mail-notifier.js";

const support = { id: "support", displayName: "Support" } as MyMailbox;

let inbox: MessageSummary[];
let shown: BrowserNotification[];
const loadInbox = vi.fn(() => Promise.resolve(inbox));
const onOpen = vi.fn();

function mail(uid: number, change: Partial<MessageSummary> = {}) {
  return fakeMessage({ uid, seen: false, ...change });
}

// Waits until everything that was asked for has been looked at.
const settle = () => vi.waitFor(() => Promise.resolve());

async function start(isWanted = true) {
  const notifier = createMailNotifier({
    loadInbox,
    isWanted: () => isWanted,
    show: (notification) => shown.push(notification),
    onOpen,
  });
  notifier.follow([support]);
  await vi.waitFor(() => {
    expect(loadInbox).toHaveBeenCalledTimes(1);
  });
  await settle();
  return async (messages: MessageSummary[]) => {
    const calls = loadInbox.mock.calls.length;
    inbox = messages;
    notifier.changed("support");
    notifier.changed("support");
    await vi.waitFor(() => {
      expect(loadInbox).toHaveBeenCalledTimes(calls + 2);
    });
    await settle();
  };
}

beforeEach(() => {
  loadInbox.mockClear();
  inbox = [mail(1)];
  shown = [];
});

describe("new mail notifications", () => {
  it("tells about new mail once", async () => {
    const change = await start();
    expect(shown).toEqual([]);

    await change([mail(2, { subject: "Hello" }), mail(1)]);
    expect(shown).toMatchObject([{ title: "Ada Vos", body: "Hello\nSupport" }]);
    shown[0]?.onClick?.();
    expect(onOpen).toHaveBeenCalledWith("support", 2);
  });

  it("stays quiet about everything else", async () => {
    const change = await start();
    await change([mail(1, { flagged: true })]);
    await change([]);
    // Moved back by a colleague, and read on a phone already.
    await change([mail(2, { date: "2026-11-01T10:00:00.000Z" }), mail(3, { seen: true })]);
    expect(shown).toEqual([]);
  });

  it("puts a lot of mail in one notification", async () => {
    const change = await start();
    await change([5, 4, 3, 2, 1].map((uid) => mail(uid)));
    expect(shown).toMatchObject([{ title: "Support", body: "4 new messages" }]);
  });

  it("doesn't catch up on what you didn't want to hear", async () => {
    const change = await start(false);
    await change([mail(2), mail(1)]);
    expect(shown).toEqual([]);
  });

  it("keeps going after the mail server was away", async () => {
    const change = await start();
    loadInbox.mockRejectedValueOnce(new Error("Gone"));
    await change([mail(2), mail(1)]);
    expect(shown).toHaveLength(1);
  });
});
