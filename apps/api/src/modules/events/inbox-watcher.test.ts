import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { MailAccount } from "../mail/imap-pool.js";
import { MailboxUnavailableError } from "../mail/mailbox-unavailable-error.js";
import type { OpenInboxFn } from "./open-inbox.js";
import { createSharedWatchers } from "./shared-watchers.js";

const account: MailAccount = {
  id: "support",
  displayName: "Support",
  server: {
    host: "mail.example.com",
    imapPort: 993,
    smtpPort: 587,
    sievePort: 4190,
    verifyCertificate: true,
  },
  credentials: { address: "support@example.com", password: "secret" },
};

const close = vi.fn();
let open: ReturnType<typeof vi.fn<OpenInboxFn>>;
let watchers: ReturnType<typeof createSharedWatchers>;

function handlers(call = 0) {
  const found = open.mock.calls[call]?.[1];
  if (!found) {
    throw new Error("Not opened that often");
  }
  return found;
}

beforeEach(() => {
  vi.useFakeTimers();
  close.mockReset();
  open = vi.fn<OpenInboxFn>().mockResolvedValue({ close });
  watchers = createSharedWatchers(open);
});

afterEach(() => {
  watchers.close();
  vi.useRealTimers();
});

describe("watching an inbox", () => {
  it("shares one connection and gathers changes", async () => {
    const [jane, sam] = [vi.fn(), vi.fn()];
    watchers.listen(account, jane);
    const stop = watchers.listen(account, sam);
    await vi.advanceTimersByTimeAsync(0);
    expect(open).toHaveBeenCalledOnce();

    handlers().onChange();
    handlers().onChange();
    await vi.advanceTimersByTimeAsync(500);
    expect(jane).toHaveBeenCalledOnce();
    stop();
    handlers().onChange();
    await vi.advanceTimersByTimeAsync(500);
    expect(jane).toHaveBeenCalledTimes(2);
    expect(sam).toHaveBeenCalledOnce();
  });

  it("closes some time after the last one left", async () => {
    const stop = watchers.listen(account, vi.fn());
    await vi.advanceTimersByTimeAsync(0);
    stop();
    await vi.advanceTimersByTimeAsync(60_000);
    const stopAgain = watchers.listen(account, vi.fn());
    await vi.advanceTimersByTimeAsync(10 * 60_000);
    expect(close).not.toHaveBeenCalled();
    expect(open).toHaveBeenCalledOnce();

    stopAgain();
    await vi.advanceTimersByTimeAsync(10 * 60_000);
    expect(close).toHaveBeenCalledOnce();
  });

  it("comes back after losing the connection, and says something may be new", async () => {
    const listener = vi.fn();
    watchers.listen(account, listener);
    await vi.advanceTimersByTimeAsync(0);
    open.mockRejectedValueOnce(new MailboxUnavailableError("UNREACHABLE"));
    handlers().onLost();
    await vi.advanceTimersByTimeAsync(5_000);
    expect(listener).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(11_000);
    expect(open).toHaveBeenCalledTimes(3);
    expect(listener).toHaveBeenCalledOnce();
  });

  it("tries a wrong password only once, until it changes", async () => {
    open.mockRejectedValueOnce(new MailboxUnavailableError("WRONG_PASSWORD"));
    const listener = vi.fn();
    watchers.listen(account, listener)();
    await vi.advanceTimersByTimeAsync(60_000);
    watchers.listen(account, listener);
    await vi.advanceTimersByTimeAsync(60 * 60_000);
    expect(open).toHaveBeenCalledOnce();

    const credentials = { ...account.credentials, password: "new" };
    watchers.listen({ ...account, credentials }, vi.fn());
    await vi.advanceTimersByTimeAsync(0);
    handlers(1).onChange();
    await vi.advanceTimersByTimeAsync(500);
    expect(listener).toHaveBeenCalledOnce();
  });
});
