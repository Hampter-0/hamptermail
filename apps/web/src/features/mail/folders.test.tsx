import type { Mailbox } from "@hamptermail/shared";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  clickButton,
  fill,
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

async function openFolder(folder: string, state: Partial<FakeApiState> = {}) {
  const api = installFakeApi({
    mailboxes: [support],
    messages: [fakeMessage({ uid: 1 })],
    ...state,
  });
  const router = renderApp(`/mail/support?folder=${encodeURIComponent(folder)}`);
  await screen.findByRole("link", { name: "Trash" }, slow);
  return { api, router };
}

async function choose(label: string) {
  fireEvent.keyDown(await screen.findByRole("button", { name: "Folder options" }), {
    key: "Enter",
  });
  fireEvent.click(await screen.findByRole("menuitem", { name: label }));
  return screen.findByRole("dialog");
}

function parentNames() {
  const options = within(screen.getByLabelText("Inside")).getAllByRole("option");
  return options.map((option) => option.textContent.trim());
}

describe("folders", () => {
  it("adds one inside another", async () => {
    const { api } = await openFolder("INBOX");
    clickButton("Add folder");
    expect(parentNames()).toEqual(["No other folder", "Clients"]);
    fill("Name", "Acme");
    fill("Inside", "Clients");
    clickButton("Save");
    expect(await screen.findByRole("link", { name: "Acme" })).toBeDefined();
    expect(api.folders).toEqual(["Clients", "Clients/Acme"]);
  });

  it("says when the name is taken", async () => {
    await openFolder("INBOX");
    clickButton("Add folder");
    fill("Name", "Clients");
    clickButton("Save");
    expect(await screen.findByText("There is already a folder with this name.")).toBeDefined();
  });

  it("renames the open one and stays in it", async () => {
    const folders = ["Clients", "Clients/Acme", "Other"];
    const { api, router } = await openFolder("Clients", { folders });
    await choose("Rename or move");
    // It can't go inside itself.
    expect(parentNames()).toEqual(["No other folder", "Other"]);
    fill("Name", "Customers");
    clickButton("Save");
    await waitFor(() => {
      expect(router.state.location.search).toMatchObject({ folder: "Customers" });
    });
    expect(await screen.findByRole("link", { name: "Customers" })).toBeDefined();
    expect(api.folders).toContain("Customers");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("removes one and goes back to the inbox", async () => {
    const { api, router } = await openFolder("Clients");
    await choose("Remove folder");
    clickButton("Remove folder");
    await waitFor(() => {
      expect(router.state.location.search).toMatchObject({ folder: "INBOX" });
    });
    expect(api.folders).toEqual([]);
    await waitFor(() => {
      expect(screen.queryByRole("link", { name: "Clients" })).toBeNull();
    });
  });

  it("empties the trash after asking", async () => {
    const { api } = await openFolder("Trash");
    await choose("Empty Trash");
    expect(api.messages).toHaveLength(1);
    clickButton("Delete everything");
    await waitFor(() => {
      expect(api.messages).toHaveLength(0);
    });
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
    });
  });

  it("only offers what you may do", async () => {
    await openFolder("Clients", { canManageFolders: false });
    expect(screen.queryByRole("button", { name: "Add folder" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Folder options" })).toBeNull();
    cleanup();
    await openFolder("Trash", { canDelete: false });
    expect(screen.queryByRole("button", { name: "Folder options" })).toBeNull();
  });

  it("leaves the inbox alone", async () => {
    await openFolder("INBOX");
    expect(screen.queryByRole("button", { name: "Folder options" })).toBeNull();
  });
});
