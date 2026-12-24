import type { Mailbox } from "@hamptermail/shared";
import { act, cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { installFakeApi, renderApp, slow, type FakeApiState } from "../../testing/fake-api.js";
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
  vi.unstubAllGlobals();
});

// Newest first, so 3 is at the top.
async function openMailbox(search = "", state: Partial<FakeApiState> = {}) {
  const messages = [1, 2, 3].map((uid) =>
    fakeMessage({ uid, seen: false, text: `Text ${String(uid)}` }),
  );
  const api = installFakeApi({ mailboxes: [support], messages, ...state });
  const router = renderApp(`/mail/support${search}`);
  await screen.findByRole("list", { name: "Messages" }, slow);
  await screen.findByRole("link", { name: "Trash" });
  return { api, router };
}

function press(key: string, target: Element = document.body) {
  fireEvent.keyDown(target, { key });
}

describe("shortcuts", () => {
  it("walks through the messages and back to the list", async () => {
    const { router } = await openMailbox();
    press("j");
    await screen.findByText("Text 3");
    press("j");
    await screen.findByText("Text 2");
    press("k");
    await screen.findByText("Text 3");
    press("Escape");
    await waitFor(() => {
      expect(router.state.location.search).not.toHaveProperty("message");
    });
  });

  it("presses the button of the open message", async () => {
    const { api } = await openMailbox("?message=2");
    await screen.findByText("Text 2");
    press("s");
    await waitFor(() => {
      expect(api.messages.find(({ uid }) => uid === 2)?.flagged).toBe(true);
    });
    press("Delete");
    await waitFor(() => {
      expect(api.lastTarget).toEqual({ role: "trash" });
    });
  });

  it("asks first before something is gone forever", async () => {
    const { api } = await openMailbox("?folder=Trash&message=2");
    await screen.findByText("Text 2");
    press("#");
    expect(await screen.findByText("Delete forever?")).toBeDefined();
    // Nothing else happens while it asks.
    press("e");
    expect(api.messages).toHaveLength(3);
  });

  it("can't do what you have no right to", async () => {
    const { api } = await openMailbox("?message=2", { canDelete: false });
    await screen.findByText("Text 2");
    press("e");
    press("#");
    expect(api.moved).toEqual([]);
  });

  it("leaves typing and other key combinations alone", async () => {
    const { api } = await openMailbox("?message=2");
    await screen.findByText("Text 2");
    press("/");
    const search = screen.getByRole("searchbox");
    expect(document.activeElement).toBe(search);
    press("e", search);
    fireEvent.keyDown(document.body, { key: "e", ctrlKey: true });
    expect(api.moved).toEqual([]);
  });

  it("shows what there is, unless you turned them off", async () => {
    await openMailbox();
    press("?");
    expect(await screen.findByText("Next message")).toBeDefined();
    cleanup();
    await openMailbox("", { preferences: { shortcuts: false } });
    press("?");
    expect(screen.queryByText("Next message")).toBeNull();
  });
});

describe("reading preferences", () => {
  it("opens the next message after one is gone", async () => {
    await openMailbox("?message=3", { preferences: { afterMove: "next" } });
    await screen.findByText("Text 3");
    press("e");
    await screen.findByText("Text 2");
    press("e");
    await screen.findByText("Text 1");
    press("e");
    expect(await screen.findByText("Pick a message to read it.")).toBeDefined();
  });

  it("only marks as read when you say so", async () => {
    const { api } = await openMailbox("?message=2", { preferences: { markRead: "never" } });
    await screen.findByText("Text 2");
    expect(api.messages.every(({ seen }) => !seen)).toBe(true);
    press("u");
    await waitFor(() => {
      expect(api.messages.find(({ uid }) => uid === 2)?.seen).toBe(true);
    });
    expect(screen.getByText("Text 2")).toBeDefined();
  });

  it("can wait a moment before marking it as read", async () => {
    const { api } = await openMailbox("", { preferences: { markRead: "later" } });
    vi.useFakeTimers({ shouldAdvanceTime: true });
    press("j");
    await screen.findByText("Text 3");
    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(api.messages.every(({ seen }) => !seen)).toBe(true);
    act(() => {
      vi.advanceTimersByTime(3000);
    });
    await waitFor(() => {
      expect(api.messages.find(({ uid }) => uid === 3)?.seen).toBe(true);
    });
  });
});
