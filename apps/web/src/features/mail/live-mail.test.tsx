import type { Mailbox } from "@hamptermail/shared";
import { act, cleanup, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { installFakeApi, renderApp, slow } from "../../testing/fake-api.js";
import { FakeEventSource } from "../../testing/fake-event-source.js";
import { fakeMessage } from "../../testing/fake-mail.js";

const support: Mailbox = {
  id: "support",
  address: "support@example.com",
  displayName: "Support",
  access: [],
};

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

async function openInbox() {
  const api = installFakeApi({ mailboxes: [support], messages: [fakeMessage({ uid: 1 })] });
  renderApp("/mail/support");
  await screen.findByText("Message 1", {}, slow);
  return api;
}

function stream() {
  const last = FakeEventSource.opened.at(-1);
  if (!last) {
    throw new Error("Nothing listens for events");
  }
  return last;
}

function setVisibility(state: DocumentVisibilityState) {
  vi.spyOn(document, "visibilityState", "get").mockReturnValue(state);
  document.dispatchEvent(new Event("visibilitychange"));
}

describe("live mail", () => {
  it("shows new mail and counts it", async () => {
    const api = await openInbox();
    api.messages.push(fakeMessage({ uid: 2, seen: false }));
    act(() => {
      stream().mail("support");
    });

    await screen.findByText("Message 2");
    const inbox = screen.getByRole("link", { name: /Inbox/ });
    expect(await within(inbox).findByLabelText("1 unread")).toBeDefined();
  });

  it("lets go while the tab is hidden, and catches up afterwards", async () => {
    const api = await openInbox();
    const first = stream();
    first.dispatchEvent(new Event("open"));
    setVisibility("hidden");
    expect(first.readyState).toBe(FakeEventSource.CLOSED);

    api.messages.push(fakeMessage({ uid: 2 }));
    setVisibility("visible");
    expect(FakeEventSource.opened).toHaveLength(2);
    stream().dispatchEvent(new Event("open"));
    await screen.findByText("Message 2");
  });

  it("tries again after an error page", async () => {
    await openInbox();
    vi.useFakeTimers();
    const first = stream();
    first.dispatchEvent(new Event("error"));
    vi.advanceTimersByTime(60_000);
    // Still busy connecting again by itself.
    expect(FakeEventSource.opened).toHaveLength(1);

    first.readyState = FakeEventSource.CLOSED;
    first.dispatchEvent(new Event("error"));
    vi.advanceTimersByTime(30_000);
    expect(FakeEventSource.opened).toHaveLength(2);
  });

  it("stops when you leave", async () => {
    await openInbox();
    cleanup();
    await waitFor(() => {
      expect(stream().readyState).toBe(FakeEventSource.CLOSED);
    });
  });
});
