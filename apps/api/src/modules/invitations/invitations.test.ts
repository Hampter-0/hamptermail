import type { Mailbox, Message } from "@hamptermail/shared";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { calendar, OUTLOOK_ZONE } from "../../testing/fake-calendar.js";
import {
  createFakeStore,
  createMailServer,
  noThread,
  summary,
} from "../../testing/fake-mail-store.js";
import type { SendRaw } from "../compose/smtp-sender.js";
import type { StoredMessage } from "../mail/read-message.js";

describe("answering an invitation", () => {
  let setup: Awaited<ReturnType<typeof createMailServer>>;
  const store = createFakeStore();
  const sendRaw = vi.fn<SendRaw>();
  const source = calendar(
    ["DTSTART;TZID=W. Europe Standard Time:20270105T100000", "DESCRIPTION:Secret", "DURATION:PT1H"],
    "REQUEST",
    OUTLOOK_ZONE,
  );

  beforeEach(async () => {
    vi.clearAllMocks();
    sendRaw.mockResolvedValue([]);
    setup = await createMailServer({ mailStore: store, sendRaw });
  });

  afterEach(async () => {
    await setup.server.app.close();
  });

  function receive(change: Partial<StoredMessage> = {}) {
    const file = { name: "invite.ics", type: "text/calendar", size: 900 };
    store.readMessage.mockResolvedValue({
      summary,
      cc: [],
      thread: { ...noThread, messageId: "<invite@example.org>" },
      warnings: [],
      unsubscribe: null,
      invitation: { source, part: "1.3", answer: "tentative" },
      content: [],
      attachments: [
        { ...file, part: "1.3" },
        { ...file, part: "2", type: "application/ics" },
        { ...file, part: "3", name: "agenda.pdf", type: "application/pdf" },
      ],
      truncated: false,
      ...change,
    });
  }

  function answer(value = "accepted") {
    const url = `${setup.url}/messages/7/invitation?folder=INBOX`;
    return setup.admin.send("POST", url, { answer: value });
  }

  it("shows a card instead of the files", async () => {
    receive();
    const message = await setup.admin.get<Message>(`${setup.url}/messages/7?folder=INBOX`);
    expect(message.invitation).toMatchObject({ answer: "tentative", part: "1.3", canAnswer: true });
    expect(message.attachments.map(({ name }) => name)).toEqual(["agenda.pdf"]);
  });

  it("tells the calendar of the organizer", async () => {
    receive();
    expect((await answer()).statusCode).toBe(204);
    expect(sendRaw.mock.calls[0]?.[1]).toEqual(["ada@example.org"]);
    const raw = sendRaw.mock.calls[0]?.[2].toString() ?? "";
    expect(raw).toContain("Subject: Accepted: Lunch, with cake");
    expect(raw).toContain("In-Reply-To: <invite@example.org>");
    expect(raw).toMatch(/Content-Type: text\/calendar;[^:]*method=REPLY/i);
    const encoded = /application\/ics[\s\S]*?\r\n\r\n([\s\S]*?)\r\n--/.exec(raw)?.[1] ?? "";
    const reply = Buffer.from(encoded, "base64").toString().replace(/\r\n /g, "");
    expect(reply).toContain("METHOD:REPLY");
    expect(reply).toContain("UID:meeting-1@example.org");
    expect(reply).toContain("SEQUENCE:2");
    expect(reply).toContain("DTSTART;TZID=W. Europe Standard Time:20270105T100000");
    expect(reply).toContain("SUMMARY:Lunch\\, with cake");
    expect(reply).toContain("TZID:W. Europe Standard Time");
    expect(reply).toMatch(/ATTENDEE;PARTSTAT=ACCEPTED;CN=Support:mailto:support@example.com/);
    expect(reply).not.toMatch(/Someone else|Secret/);
    expect(store.markAnswered.mock.calls[0]?.slice(1)).toEqual(["INBOX", 7, "accepted"]);
  });

  it("still counts when the mail server can't keep the mark", async () => {
    receive();
    store.markAnswered.mockRejectedValueOnce(new Error("No keywords here"));
    expect((await answer("declined")).statusCode).toBe(204);
  });

  it("doesn't answer a fake, a wrong word, or without the right to send", async () => {
    receive({ warnings: ["FAILED_CHECKS"] });
    expect((await answer()).statusCode).toBe(404);
    receive({ invitation: undefined });
    expect((await answer()).statusCode).toBe(404);
    receive();
    expect((await answer("perhaps")).statusCode).toBe(400);

    const [mailbox] = await setup.admin.get<Mailbox[]>("/api/mailboxes");
    const access = mailbox?.access.map((entry) => ({ ...entry, canSend: false }));
    await setup.admin.send("PUT", `/api/mailboxes/${setup.mailboxId}/access`, { access });
    expect((await answer()).statusCode).toBe(403);
    expect(sendRaw).not.toHaveBeenCalled();
  });
});
