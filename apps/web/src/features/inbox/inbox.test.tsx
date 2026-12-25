import type { InboxMessage, Mailbox } from "@hamptermail/shared";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { clickButton, installFakeApi, renderApp, slow } from "../../testing/fake-api.js";
import type { FakeApiState } from "../../testing/fake-api.js";
import { fakeMessage } from "../../testing/fake-mail.js";

function mailbox(id: string, displayName: string): Mailbox {
  return { id, address: `${id}@example.com`, displayName, access: [] };
}

const both = [mailbox("support", "Support"), mailbox("billing", "Billing")];

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function setUp(state: Partial<FakeApiState> = {}) {
  const invoice: InboxMessage = {
    ...fakeMessage({ uid: 1, subject: "Invoice", date: "2026-12-03T10:00:00.000Z" }),
    mailboxId: "billing",
  };
  const api = installFakeApi({
    mailboxes: both,
    messages: [
      fakeMessage({ uid: 1, subject: "Question", seen: false, date: "2026-12-02T10:00:00.000Z" }),
      fakeMessage({ uid: 2, subject: "Newest", date: "2026-12-04T10:00:00.000Z" }),
    ],
    otherInboxes: { messages: [invoice], failed: [] },
    ...state,
  });
  return { api, router: renderApp("/inbox") };
}

async function rows() {
  const list = await screen.findByRole("list", { name: "Messages" }, slow);
  return within(list).getAllByRole("link");
}

describe("all inboxes", () => {
  it("shows every mailbox in one list, and opens a message in its own", async () => {
    const { router } = setUp();
    const [newest, invoice, question] = await rows();
    expect(newest?.textContent).toContain("Newest");
    expect(invoice?.textContent).toContain("Billing");
    expect(question?.textContent).toContain("Unread");

    fireEvent.click(question ?? document.body);
    await screen.findByText("Hello there");
    expect(router.state.location.search).toEqual({ mailbox: "support", message: 1 });
    // The one with the same number in the other mailbox stays as it is.
    await waitFor(async () => {
      expect((await rows())[2]?.textContent).not.toContain("Unread");
    });

    clickButton("Delete");
    await screen.findByText("Moved message to Trash.");
    const left = (await rows()).map((row) => row.textContent);
    expect(left).toHaveLength(2);
    expect(left[1]).toContain("Invoice");
  });

  it("asks where a new message comes from", async () => {
    const { router } = setUp();
    await rows();
    fireEvent.keyDown(screen.getByRole("button", { name: "New" }), { key: "Enter" });
    fireEvent.click(await screen.findByRole("menuitem", { name: "billing@example.com" }));
    await waitFor(() => {
      expect(router.state.location.search).toEqual({
        mailbox: "billing",
        compose: { kind: "new" },
      });
    });
  });

  it("says which mailbox doesn't work", async () => {
    setUp({
      otherInboxes: { messages: [], failed: [{ mailboxId: "billing", reason: "UNREACHABLE" }] },
    });
    expect(await rows()).toHaveLength(2);
    expect(screen.getByRole("alert").textContent).toContain("Could not open Billing");
  });

  it("isn't in the sidebar when you have one mailbox", async () => {
    installFakeApi({ mailboxes: [mailbox("support", "Support")] });
    renderApp("/");
    await screen.findByText("The mailboxes you can use.", {}, slow);
    expect(screen.queryByRole("link", { name: /All inboxes/ })).toBeNull();
  });
});
