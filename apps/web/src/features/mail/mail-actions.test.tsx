import type { Mailbox } from "@hamptermail/shared";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  clickButton,
  installFakeApi,
  renderApp,
  slow,
  type FakeApiState,
} from "../../testing/fake-api.js";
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

async function openMailbox(search = "", state: Partial<FakeApiState> = {}) {
  const messages = [1, 2].map((uid) => fakeMessage({ uid }));
  const api = installFakeApi({ mailboxes: [support], messages, ...state });
  renderApp(`/mail/support${search}`);
  await screen.findByRole("list", { name: "Messages" }, slow);
  // The buttons depend on what kind of folder this is.
  await screen.findByRole("link", { name: "Trash" });
  return api;
}

function subjects() {
  const list = screen.getByRole("list", { name: "Messages" });
  return within(list)
    .queryAllByRole("checkbox")
    .map((box) => box.getAttribute("aria-label"));
}

// Drags the row of a message to a folder in the sidebar.
function drag(subject: string, folder: string) {
  const dataTransfer = { clearData: vi.fn(), setData: vi.fn(), setDragImage: vi.fn() };
  const list = screen.getByRole("list", { name: "Messages" });
  const row = within(list).getByRole("link", { name: new RegExp(subject) });
  const target = screen.getByRole("link", { name: new RegExp(`^${folder}`) });
  fireEvent.dragStart(row, { dataTransfer });
  fireEvent.dragOver(target, { dataTransfer });
  fireEvent.drop(target, { dataTransfer });
  fireEvent.dragEnd(row, { dataTransfer });
}

describe("moving and deleting mail", () => {
  it("moves an open message to the trash, and back again", async () => {
    const api = await openMailbox("?message=2");
    await screen.findByText("Hello there");

    clickButton("Delete");

    await screen.findByText("Moved message to Trash.");
    expect(api.lastTarget).toEqual({ role: "trash" });
    expect(subjects()).toEqual(["Select Message 1"]);
    expect(screen.getByText("Pick a message to read it.")).toBeDefined();

    clickButton("Undo");
    await waitFor(() => {
      expect(subjects()).toEqual(["Select Message 2", "Select Message 1"]);
    });
  });

  it("moves a message you drag to a folder", async () => {
    const api = await openMailbox();
    drag("Message 2", "Trash");

    await screen.findByText("Moved message to Trash.");
    expect(api.lastTarget).toEqual({ folder: "Trash" });
    expect(subjects()).toEqual(["Select Message 1"]);
  });

  it("takes every ticked message along, but not to the folder they're in", async () => {
    const api = await openMailbox();
    fireEvent.click(screen.getByLabelText("Select Message 1"));
    fireEvent.click(screen.getByLabelText("Select Message 2"));
    drag("Message 1", "Inbox");
    expect(api.lastTarget).toBeUndefined();

    drag("Message 1", "Sent");
    await screen.findByText("Moved 2 messages to Sent.");
  });

  it("does something with several messages at once", async () => {
    const api = await openMailbox();
    fireEvent.click(screen.getByLabelText("Select Message 1"));
    fireEvent.click(screen.getByLabelText("Select all"));
    expect(screen.getByText("2 selected")).toBeDefined();

    clickButton("Mark as unread");
    await waitFor(() => {
      expect(api.messages.map(({ seen }) => seen)).toEqual([false, false]);
    });
    expect(screen.queryByRole("toolbar", { name: "Selected messages" })).toBeNull();

    fireEvent.click(screen.getByLabelText("Select Message 1"));
    fireEvent.click(screen.getByLabelText("Select Message 2"));
    clickButton("Archive");
    await screen.findByText("Moved 2 messages to Archive.");
    expect(await screen.findByText("No messages here.")).toBeDefined();
  });

  it("skips nothing when you load more after moving some away", async () => {
    const messages = [1, 2, 3, 4].map((uid) => fakeMessage({ uid }));
    await openMailbox("", { messages });
    fireEvent.click(screen.getByLabelText("Select Message 4"));
    clickButton("Archive");
    await screen.findByText("Moved message to Archive.");
    clickButton("Load older messages");

    await waitFor(() => {
      expect(subjects()).toEqual(["Select Message 3", "Select Message 2", "Select Message 1"]);
    });
  });

  it("moves to a folder you pick", async () => {
    const api = await openMailbox("?message=1");
    await screen.findByText("Hello there");

    fireEvent.keyDown(screen.getByRole("button", { name: "Move to a folder" }), { key: "Enter" });
    expect(await screen.findByRole("menuitem", { name: "Trash" })).toBeDefined();
    expect(screen.queryByRole("menuitem", { name: "Inbox" })).toBeNull();
    fireEvent.click(screen.getByRole("menuitem", { name: "Clients" }));

    await screen.findByText("Moved message to Clients.");
    expect(api.lastTarget).toEqual({ folder: "Clients" });
  });

  it("asks before deleting from the trash", async () => {
    const api = await openMailbox("?folder=Trash&message=1");
    await screen.findByText("Hello there");

    clickButton("Delete forever");
    expect(api.messages).toHaveLength(2);
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Delete forever" }));

    await waitFor(() => {
      expect(api.messages.map(({ uid }) => uid)).toEqual([2]);
    });
  });

  it("hides the buttons from people who can only read", async () => {
    await openMailbox("?message=1", { canDelete: false });
    await screen.findByText("Hello there");

    expect(screen.getByRole("button", { name: "Star" })).toBeDefined();
    for (const name of ["Delete", "Archive", "Mark as spam", "Move to a folder"]) {
      expect(screen.queryByRole("button", { name })).toBeNull();
    }
  });
});
