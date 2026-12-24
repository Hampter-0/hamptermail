import type { Domain, Mailbox } from "@hamptermail/shared";
import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  clickButton,
  fill,
  installFakeApi,
  renderApp,
  slow,
  testPassword,
} from "../../testing/fake-api.js";

const domain: Domain = {
  id: "domain",
  name: "example.com",
  host: "mail.example.com",
  imapPort: 993,
  smtpPort: 587,
  sievePort: 4190,
  verifyCertificate: true,
  mailboxCount: 1,
};
const support: Mailbox = {
  id: "support",
  address: "support@example.com",
  displayName: "Support",
  access: [],
};

function openPage(addresses: string[], mailboxes: Mailbox[] = [{ ...support }]) {
  const api = installFakeApi({
    domains: [domain],
    mailboxes,
    serverAccounts: { status: "ready", addresses },
  });
  renderApp("/settings/mailboxes");
  return api;
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("mailboxes on the mail server", () => {
  it("creates one", async () => {
    const api = openPage([], []);
    await screen.findByRole("button", { name: "New mailbox" }, slow);

    clickButton("New mailbox");
    fill("Name", "Support");
    fill("Address", support.address);
    fill("Mailbox password", "short");
    clickButton("Create mailbox");
    expect(await screen.findByText("Use at least 10 characters")).toBeDefined();
    fill("Mailbox password", testPassword);
    clickButton("Create mailbox");

    await screen.findByRole("list", { name: "Mailboxes" }, slow);
    expect(api.serverAccounts.addresses).toEqual([support.address]);
  });

  it("offers to link what's there already", async () => {
    openPage([support.address, "sales@example.com"]);
    const list = await screen.findByRole("list", { name: "Not linked yet" }, slow);
    expect(within(list).getAllByRole("listitem")).toHaveLength(1);

    clickButton("Link sales@example.com");
    expect(screen.getByLabelText<HTMLInputElement>("Address").value).toBe("sales@example.com");
  });

  it("changes the password on the mail server too", async () => {
    const api = openPage([support.address]);
    await screen.findByText("Nobody has access", {}, slow);

    clickButton("Edit Support");
    fill("New mailbox password", testPassword);
    clickButton("Save");

    await vi.waitFor(() => {
      expect(api.requests).toContainEqual({
        route: "PUT /api/mailboxes/support/server-password",
        body: { password: testPassword },
      });
    });
  });

  it("explains why the last one can't be deleted", async () => {
    openPage([support.address]);
    await screen.findByText("Nobody has access", {}, slow);

    clickButton("Delete Support");
    clickButton("Delete mailbox");
    expect((await screen.findByRole("alert")).textContent).toContain("at least one mailbox");
  });

  it("only links when it can't change the mail server, and says what's wrong", async () => {
    installFakeApi({ domains: [domain], serverAccounts: { status: "read-only", addresses: [] } });
    renderApp("/settings/mailboxes");
    expect((await screen.findByRole("alert", {}, slow)).textContent).toContain("user 1000");
    expect(screen.queryByRole("button", { name: "New mailbox" })).toBeNull();
  });
});
