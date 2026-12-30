import type { Mailbox } from "@hamptermail/shared";
import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { clickButton, installFakeApi, renderApp, slow } from "../../testing/fake-api.js";

function mailbox(id: string, address: string, displayName: string): Mailbox {
  return { id, address, displayName, access: [] };
}

const noreply = mailbox("one", "noreply@example.com", "Noreply");
const billing = mailbox("two", "billing@example.com", "Billing");
const otherNoreply = mailbox("three", "noreply@example.org", "Noreply");

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

async function sidebar() {
  return within(await screen.findByRole("region", { name: "Mailboxes" }, slow));
}

describe("mailboxes in the sidebar", () => {
  it("groups them by domain, and remembers which ones you closed", async () => {
    installFakeApi({ mailboxes: [billing, noreply, otherNoreply] });
    renderApp("/");
    expect((await sidebar()).getAllByRole("link", { name: "Noreply" })).toHaveLength(2);

    clickButton("example.com");
    expect((await sidebar()).getAllByRole("link", { name: "Noreply" })).toHaveLength(1);
    expect((await sidebar()).queryByRole("link", { name: "Billing" })).toBeNull();

    cleanup();
    renderApp("/");
    const closed = (await sidebar()).getByRole("button", { name: "example.com" });
    expect(closed.getAttribute("aria-expanded")).toBe("false");
  });

  it("leaves out the domain when there is only one", async () => {
    installFakeApi({ mailboxes: [billing, noreply] });
    renderApp("/");

    expect((await sidebar()).getByRole("link", { name: "Billing" })).toBeDefined();
    expect((await sidebar()).queryByRole("button", { name: "example.com" })).toBeNull();
  });
});
