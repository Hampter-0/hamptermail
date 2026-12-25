import type { Mailbox, Message } from "@hamptermail/shared";
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { clickButton, installFakeApi, renderApp, slow } from "../../testing/fake-api.js";
import { fakeMessage } from "../../testing/fake-mail.js";

const support: Mailbox = {
  id: "support",
  address: "support@example.com",
  displayName: "Support",
  access: [],
};

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

async function open(unsubscribe: Message["unsubscribe"], canSend = true) {
  const api = installFakeApi({
    mailboxes: [support],
    messages: [fakeMessage({ uid: 1, unsubscribe })],
    canSend,
  });
  renderApp("/mail/support?message=1");
  await screen.findByText("Hello there", {}, slow);
  return api;
}

describe("unsubscribing", () => {
  it("asks first, and then tells the sender", async () => {
    const api = await open({ kind: "mail" });
    clickButton("Unsubscribe");
    const dialog = await screen.findByRole("dialog", { name: "Unsubscribe from Ada Vos?" });
    fireEvent.click(within(dialog).getByRole("button", { name: "Unsubscribe" }));

    await screen.findByText("Unsubscribed from Ada Vos.");
    expect(api.requests.map(({ route }) => route)).toContain(
      "POST /api/my-mailboxes/support/messages/1/unsubscribe?folder=INBOX",
    );
    expect(screen.queryByRole("button", { name: "Unsubscribe" })).toBeNull();
  });

  it("opens the page of the sender when that's the only way", async () => {
    await open({ kind: "link", url: "https://news.example/stop" });
    const link = screen.getByRole("link", { name: "Unsubscribe" });
    expect(link.getAttribute("href")).toBe("https://news.example/stop");
    expect(link.getAttribute("rel")).toContain("noreferrer");
  });

  it("isn't there for normal mail, or when you can't send", async () => {
    await open(null);
    expect(screen.queryByText("Unsubscribe")).toBeNull();
    cleanup();
    await open({ kind: "mail" }, false);
    expect(screen.queryByText("Unsubscribe")).toBeNull();
  });
});
