import type { Domain, Mailbox } from "@hamptermail/shared";
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { testInviteUrl } from "../../testing/fake-admin.js";
import {
  clickButton,
  fill,
  installFakeApi,
  renderApp,
  slow,
  testPassword,
  testUser,
} from "../../testing/fake-api.js";

const domain: Domain = {
  id: "domain",
  name: "example.com",
  host: "mail.example.com",
  imapPort: 993,
  smtpPort: 587,
  sievePort: 4190,
  verifyCertificate: true,
  mailboxCount: 0,
};
const support: Mailbox = {
  id: "support",
  address: "support@example.com",
  displayName: "Support",
  access: [],
};

function listItems(label: string) {
  return within(screen.getByRole("list", { name: label })).getAllByRole("listitem");
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("admin settings", () => {
  it("only shows the admin tabs to admins", async () => {
    installFakeApi({ role: "user" });
    renderApp("/settings/users");

    await screen.findByRole("heading", { name: "Two-step verification" }, slow);
    expect(screen.queryByRole("link", { name: "Users" })).toBeNull();
  });

  it("adds a domain with the usual ports", async () => {
    const api = installFakeApi();
    renderApp("/settings/domains");
    await screen.findByRole("heading", { name: "Domains" }, slow);

    clickButton("Add domain");
    fill("Domain", "example.com");
    clickButton("Save");
    expect(await screen.findByText(/Enter a hostname/)).toBeDefined();
    fill("Mail server", "mail.example.com");
    clickButton("Save");

    expect(await screen.findByRole("list", { name: "Domains" }, slow)).toBeDefined();
    expect(api.domains).toEqual([domain]);
  });

  it("asks for a domain before mailboxes", async () => {
    installFakeApi();
    renderApp("/settings/mailboxes");

    expect(await screen.findByRole("link", { name: "Add a domain first" }, slow)).toBeDefined();
  });

  it("links a mailbox once the password is right", async () => {
    installFakeApi({ domains: [domain] });
    renderApp("/settings/mailboxes");
    await screen.findByRole("heading", { name: "Mailboxes" }, slow);

    clickButton("Link mailbox");
    fill("Name", "Support");
    fill("Address", support.address);
    fill("Mailbox password", "wrong");
    clickButton("Link mailbox");
    expect((await screen.findByRole("alert")).textContent).toContain("didn't accept");

    fill("Mailbox password", testPassword);
    clickButton("Link mailbox");
    await screen.findByRole("list", { name: "Mailboxes" }, slow);
    expect(listItems("Mailboxes")[0]?.textContent).toContain(support.address);
  });

  it("gives someone access with the usual rights", async () => {
    const api = installFakeApi({ domains: [domain], mailboxes: [{ ...support }] });
    renderApp("/settings/mailboxes");
    await screen.findByText("Nobody has access", {}, slow);

    clickButton("Access to Support");
    fireEvent.click(screen.getByRole("switch", { name: "Jane Doe" }));
    fireEvent.click(screen.getByLabelText("Manage folders"));
    clickButton("Save");

    await screen.findByText("1 user", {}, slow);
    expect(api.mailboxes[0]?.access).toEqual([
      {
        userId: testUser.id,
        canSend: true,
        canDelete: true,
        canManageFolders: true,
        canManageSettings: false,
      },
    ]);
  });

  it("invites a user and shows the link", async () => {
    installFakeApi();
    renderApp("/settings/users");
    await screen.findByRole("list", { name: "Users" }, slow);
    expect(screen.queryByRole("button", { name: "Remove Jane Doe" })).toBeNull();

    clickButton("Invite user");
    fill("Name", "Sam Smit");
    fill("Email", "sam@example.com");
    clickButton("Send invite");

    const link = await screen.findByLabelText<HTMLInputElement>("Invite link");
    expect(link.value).toBe(testInviteUrl);
    clickButton("Close");
    expect(await screen.findByRole("button", { name: "Invite Sam Smit again" })).toBeDefined();
  });

  it("explains why a domain can't be removed", async () => {
    installFakeApi({ domains: [domain] });
    renderApp("/settings/domains");
    await screen.findByRole("list", { name: "Domains" }, slow);

    clickButton("Remove example.com");
    clickButton("Remove domain");

    expect((await screen.findByRole("alert")).textContent).toContain("still has mailboxes");
  });
});
