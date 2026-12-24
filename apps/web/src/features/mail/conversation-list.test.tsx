import type { Mailbox } from "@hamptermail/shared";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  clickButton,
  installFakeApi,
  renderApp,
  slow,
  type FakeApiState,
} from "../../testing/fake-api.js";
import { installFakeLayout } from "../../testing/fake-layout.js";
import { fakeMessage } from "../../testing/fake-mail.js";

const support: Mailbox = {
  id: "support",
  address: "support@example.com",
  displayName: "Support",
  access: [],
};

beforeEach(installFakeLayout);

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

// Messages 1 and 3 belong together.
async function openMailbox(search = "", state: Partial<FakeApiState> = {}) {
  const messages = [
    fakeMessage({ uid: 1, seen: false, references: ["1"] }),
    fakeMessage({ uid: 2 }),
    fakeMessage({ uid: 3, references: ["1"] }),
  ];
  const api = installFakeApi({ mailboxes: [support], messages, ...state });
  renderApp(`/mail/support${search}`);
  await screen.findByRole("list", { name: "Messages" }, slow);
  await screen.findByRole("link", { name: "Trash" });
  return api;
}

function rows() {
  const list = screen.getByRole("list", { name: "Messages" });
  return within(list)
    .getAllByRole("checkbox")
    .map((box) => box.getAttribute("aria-label"));
}

const toggleName = "2 messages in this conversation";

describe("conversations in the list", () => {
  it("opens and closes one", async () => {
    await openMailbox();
    expect(rows()).toEqual(["Select Message 3", "Select Message 2"]);
    // The older one is unread.
    expect(screen.getByText("Unread", { selector: ".sr-only" })).toBeDefined();
    expect(screen.queryByRole("button", { name: "Load older messages" })).toBeNull();

    clickButton(toggleName);
    expect(rows()).toEqual(["Select Message 3", "Select Message 1", "Select Message 2"]);
    clickButton(toggleName);
    expect(rows()).toHaveLength(2);
  });

  it("takes the whole conversation when it's closed, and one message when it's open", async () => {
    const api = await openMailbox();
    fireEvent.click(screen.getByLabelText("Select Message 3"));
    expect(screen.getByText("2 selected")).toBeDefined();
    fireEvent.click(screen.getByLabelText("Select Message 3"));

    clickButton(toggleName);
    fireEvent.click(screen.getByLabelText("Select Message 1"));
    expect(screen.getByText("1 selected")).toBeDefined();
    clickButton("Archive");
    await waitFor(() => {
      expect(api.moved.map(({ uid }) => uid)).toEqual([1]);
    });
  });

  it("can be turned off, and remembers that", async () => {
    const api = await openMailbox();
    clickButton("Group conversations");
    await waitFor(() => {
      expect(rows()).toEqual(["Select Message 3", "Select Message 2"]);
      expect(screen.queryByRole("button", { name: toggleName })).toBeNull();
    });
    expect(await screen.findByRole("button", { name: "Load older messages" })).toBeDefined();
    expect(api.preferences).toEqual({ groupConversations: false });
  });
});

describe("the conversation of a message", () => {
  it("opens the others in place", async () => {
    const other = fakeMessage({ uid: 1, seen: false, text: "What came before" });
    const api = await openMailbox("?message=3", {
      conversation: [{ ...other, folder: "INBOX" }],
      messages: [other, fakeMessage({ uid: 3 })],
    });
    const panel = await screen.findByRole("region", { name: "Also in this conversation" }, slow);
    fireEvent.click(within(panel).getByRole("button", { expanded: false }));

    expect(await within(panel).findByText("What came before")).toBeDefined();
    await waitFor(() => {
      expect(api.messages[0]?.seen).toBe(true);
    });
  });
});
