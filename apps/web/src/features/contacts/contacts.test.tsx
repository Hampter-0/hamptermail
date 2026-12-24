import type { Mailbox, Suggestion } from "@hamptermail/shared";
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clickButton, fill, installFakeApi, renderApp, slow } from "../../testing/fake-api.js";
import * as downloads from "../../lib/download.js";
import { installFakeLayout } from "../../testing/fake-layout.js";
import { writeVcards } from "./vcard/write-vcards.js";

const support: Mailbox = {
  id: "support",
  address: "support@example.com",
  displayName: "Support",
  access: [],
};
const ada: Suggestion = { name: "Ada Vos", address: "ada@example.org", remembered: false };
const bob: Suggestion = { name: "", address: "bob@example.org", remembered: true };

beforeEach(installFakeLayout);

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("contacts", () => {
  it("adds, finds and removes one", async () => {
    const api = installFakeApi({ mailboxes: [support] });
    renderApp("/contacts");
    fireEvent.click(await screen.findByRole("button", { name: "Add contact" }, slow));
    fill("Name", "Ada Vos");
    fill("Email address", "ada");
    clickButton("Save");
    expect(await screen.findByText("Enter a valid email address")).toBeDefined();
    fill("Email address", "Ada@example.org");
    clickButton("Save");

    await screen.findByText("ada@example.org");
    expect(api.contacts[0]).toMatchObject({ name: "Ada Vos", mailboxId: null });
    fill("Search contacts", "zoe");
    expect(screen.getByText("Nobody found.")).toBeDefined();
    fill("Search contacts", "VOS");
    clickButton("Remove Ada Vos");
    clickButton("Remove contact");
    expect(await screen.findByText("No contacts yet.")).toBeDefined();
  });
});

describe("importing and exporting", () => {
  function pickFile(text: string) {
    const file = new File([text], "contacts.vcf");
    // jsdom doesn't have this one yet.
    file.arrayBuffer = () => Promise.resolve(new TextEncoder().encode(text).buffer);
    fireEvent.change(screen.getByLabelText("File"), { target: { files: [file] } });
  }

  it("imports a file and tells what happened", async () => {
    const own = { ...ada, id: "ada", mailboxId: null, canEdit: true };
    const api = installFakeApi({ mailboxes: [support], contacts: [own] });
    renderApp("/contacts");
    fireEvent.click(await screen.findByRole("button", { name: "Import" }, slow));
    clickButton("Import");
    expect(await screen.findByText("Pick a file with contacts first")).toBeDefined();

    const cards = [ada, { name: "Kim", address: "kim@example.org" }];
    pickFile(`${writeVcards(cards)}BEGIN:VCARD\nFN:No Mail\nEND:VCARD`);
    await screen.findByText("2 contacts found. 1 without an email address left out.");
    clickButton("Import");
    expect(
      await screen.findByText("Added 1 contact. 1 already there, and not changed."),
    ).toBeDefined();
    expect(api.contacts).toHaveLength(2);
  });

  it("exports one address book", async () => {
    const contacts = [
      { ...ada, id: "ada", mailboxId: null, canEdit: true },
      { name: "Kim", address: "kim@example.org", id: "kim", mailboxId: "support", canEdit: true },
    ];
    installFakeApi({ mailboxes: [support], contacts });
    const download = vi.spyOn(downloads, "downloadFile").mockReturnValue();
    renderApp("/contacts");
    fireEvent.click(await screen.findByRole("button", { name: "Export" }, slow));
    fill("Which contacts", "support");
    clickButton("Download");
    await waitFor(() => {
      expect(download).toHaveBeenCalledOnce();
    });
    expect(download.mock.lastCall?.[2]).toContain("kim@example.org");
    expect(download.mock.lastCall?.[2]).not.toContain("ada@example.org");
  });
});

describe("completing addresses", () => {
  async function openCompose() {
    const api = installFakeApi({ mailboxes: [support], suggestions: [ada, bob] });
    const compose = encodeURIComponent(JSON.stringify({ kind: "new" }));
    renderApp(`/mail/support?folder=INBOX&compose=${compose}`);
    return { api, to: await screen.findByLabelText<HTMLInputElement>("To", {}, slow) };
  }

  it("picks someone with the keyboard", async () => {
    const { to } = await openCompose();
    fill("To", "example");
    await screen.findByRole("option", { name: /Ada Vos/ });
    fireEvent.keyDown(to, { key: "ArrowDown" });
    fireEvent.keyDown(to, { key: "Enter" });
    expect(to.value).toBe("bob@example.org, ");
    expect(screen.queryByRole("listbox")).toBeNull();

    // Bob is already in there.
    fill("To", "bob@example.org, exa");
    await screen.findByRole("option", { name: /Ada Vos/ });
    expect(screen.getAllByRole("option")).toHaveLength(1);
    fireEvent.keyDown(to, { key: "Tab" });
    expect(to.value).toBe("bob@example.org, Ada Vos <ada@example.org>, ");
  });

  it("puts the cursor right after the one you picked", async () => {
    const { to } = await openCompose();
    fill("To", "exa, eve@example.org");
    to.setSelectionRange(3, 3);
    fireEvent.input(to, { target: { value: "exam, eve@example.org", selectionStart: 4 } });
    fireEvent.click(await screen.findByRole("option", { name: /Ada Vos/ }));
    expect(to.value).toBe("Ada Vos <ada@example.org>, eve@example.org");
    expect(to.selectionStart).toBe("Ada Vos <ada@example.org>, ".length);
  });

  it("leaves a whole address alone", async () => {
    const { to } = await openCompose();
    fill("To", "da@example.org");
    await screen.findByRole("option");
    fireEvent.keyDown(to, { key: "Tab" });
    expect(to.value).toBe("da@example.org");
  });

  it("forgets an address", async () => {
    await openCompose();
    fill("To", "example");
    fireEvent.click(await screen.findByRole("button", { name: "Forget bob@example.org" }));
    await waitFor(() => {
      expect(screen.getAllByRole("option")).toHaveLength(1);
    });
    expect(screen.queryByRole("button", { name: /^Forget/ })).toBeNull();
  });
});
