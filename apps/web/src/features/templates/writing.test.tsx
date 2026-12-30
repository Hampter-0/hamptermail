import type { Mailbox, Template } from "@hamptermail/shared";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clickButton, fill, installFakeApi, renderApp, slow } from "../../testing/fake-api.js";
import { installFakeLayout } from "../../testing/fake-layout.js";
import { fakeMessage } from "../../testing/fake-mail.js";

const support: Mailbox = {
  id: "support",
  address: "support@example.com",
  displayName: "Support",
  access: [],
};
const thanks: Template = {
  id: "new",
  name: "Thanks",
  html: "<p>Thanks from {{user.name}}</p>",
  mailboxId: null,
  canEdit: true,
};
const signature = "<p>{{user.name}} of {{mailbox.name}}</p>";

beforeEach(installFakeLayout);

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function composePath(kind: string) {
  const compose = encodeURIComponent(JSON.stringify({ kind, uid: 7 }));
  return `/mail/support?folder=INBOX&message=7&compose=${compose}`;
}

function openMenu(name: string) {
  fireEvent.keyDown(screen.getByRole("button", { name }), { key: "Enter" });
}

describe("signatures", () => {
  it("changes one", async () => {
    const api = installFakeApi({ mailboxes: [support], signature });
    renderApp("/settings/signatures");
    await screen.findByText("{{user.name}} of {{mailbox.name}}", {}, slow);
    clickButton("Edit signature of support@example.com");
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByLabelText("Signature").textContent).toContain("{{user.name}}");
    clickButton("Save");

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
    });
    expect(api.requests.find(({ route }) => route.startsWith("PUT"))?.body).toEqual({
      html: signature,
    });
  });

  it("only offers mailboxes you may change", async () => {
    installFakeApi({ mailboxes: [support], canManageSettings: false });
    renderApp("/settings/signatures");
    expect(await screen.findByText(/There are no mailboxes/, {}, slow)).toBeDefined();
  });

  it("goes under a reply, but not again under a draft", async () => {
    const messages = [fakeMessage({ uid: 7, subject: "Offer" })];
    installFakeApi({ mailboxes: [support], messages, signature });
    renderApp(composePath("reply"));
    const editor = await screen.findByLabelText("Message text", {}, slow);
    expect(editor.textContent).toBe("Jane Doe of Support");

    cleanup();
    renderApp(composePath("draft"));
    const draft = await screen.findByLabelText("Message text", {}, slow);
    expect(draft.textContent).not.toContain("Jane Doe of Support");
  });

  it("doesn't make a draft by itself", async () => {
    const api = installFakeApi({ mailboxes: [support], signature });
    renderApp(composePath("new"));
    await screen.findByLabelText("Message text", {}, slow);
    clickButton("Close and keep as draft");
    await waitFor(() => {
      expect(screen.queryByLabelText("Message text")).toBeNull();
    });
    expect(api.drafts).toHaveLength(0);
  });
});

describe("templates", () => {
  it("doesn't save an empty one", async () => {
    const api = installFakeApi({ mailboxes: [support] });
    renderApp("/settings/templates");
    fireEvent.click(await screen.findByRole("button", { name: "Add template" }, slow));
    clickButton("Save");
    expect(await screen.findByText("Write something first")).toBeDefined();
    expect(api.templates).toHaveLength(0);
  });

  it("renames and removes one", async () => {
    installFakeApi({ mailboxes: [support], templates: [thanks] });
    renderApp("/settings/templates");
    fireEvent.click(await screen.findByRole("button", { name: "Edit Thanks" }, slow));
    fill("Name", "Bye");
    clickButton("Save");
    fireEvent.click(await screen.findByRole("button", { name: "Remove Bye" }, slow));
    clickButton("Remove template");
    expect(await screen.findByText("No templates yet.")).toBeDefined();
  });

  it("shows shared ones you can't change without buttons", async () => {
    const shared = { ...thanks, mailboxId: "support", canEdit: false };
    installFakeApi({ mailboxes: [support], templates: [shared] });
    renderApp("/settings/templates");
    await screen.findByText("Thanks", {}, slow);
    expect(screen.queryByRole("button", { name: "Edit Thanks" })).toBeNull();
  });

  it("inserts one while writing, but none of another mailbox", async () => {
    const other = { ...thanks, id: "other", name: "Other", mailboxId: "sales" };
    installFakeApi({ mailboxes: [support], templates: [thanks, other] });
    renderApp(composePath("new"));
    const editor = await screen.findByLabelText("Message text", {}, slow);
    await screen.findByRole("button", { name: "Insert a template" });
    openMenu("Insert a template");
    expect(screen.queryByRole("menuitem", { name: "Other" })).toBeNull();
    fireEvent.click(await screen.findByRole("menuitem", { name: "Thanks" }));

    await waitFor(() => {
      expect(editor.textContent).toBe("Thanks from Jane Doe");
    });
  });
});
