import type { Filter, Mailbox } from "@hamptermail/shared";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { clickButton, fill, installFakeApi, renderApp, slow } from "../../testing/fake-api.js";
import { noFilters } from "../../testing/fake-filters.js";

const support: Mailbox = {
  id: "support",
  address: "support@example.com",
  displayName: "Support",
  access: [],
};

function filter(number: number, name: string): Filter {
  return {
    id: `00000000-0000-4000-8000-00000000000${String(number)}`,
    name,
    enabled: true,
    match: "all",
    conditions: [{ field: "subject", operator: "contains", value: name }],
    actions: [{ type: "move", folder: "Clients" }],
    stop: true,
  };
}

const two = { ...noFilters, filters: [filter(1, "One"), filter(2, "Two")] };

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

async function dialogClosed() {
  await waitFor(() => {
    expect(screen.queryByRole("dialog")).toBeNull();
  });
}

describe("filters", () => {
  it("adds one with two actions", async () => {
    const api = installFakeApi({ mailboxes: [support] });
    renderApp("/settings/filters");
    fireEvent.click(await screen.findByRole("button", { name: "Add filter" }, slow));
    fill("Name", "Invoices");
    fill("Where to look", "body");
    expect(within(screen.getByLabelText("How to compare")).getAllByRole("option")).toHaveLength(2);
    fill("What to look for", "invoice");
    await screen.findByRole("option", { name: "Clients" });
    fill("Folder", "Clients");
    clickButton("Add action");
    clickButton("Save");
    await dialogClosed();

    expect(api.filters?.filters).toMatchObject([
      {
        name: "Invoices",
        match: "all",
        conditions: [{ field: "body", operator: "contains", value: "invoice" }],
        actions: [{ type: "move", folder: "Clients" }, { type: "markRead" }],
        stop: true,
      },
    ]);
    expect(await screen.findByText(/Text contains "invoice" → Move to Clients/)).toBeDefined();
  });

  it("says what is missing", async () => {
    const api = installFakeApi({ mailboxes: [support] });
    renderApp("/settings/filters");
    fireEvent.click(await screen.findByRole("button", { name: "Add filter" }, slow));
    clickButton("Save");
    expect(await screen.findByText("Fill in what to look for")).toBeDefined();
    expect(screen.getByText("Choose a folder", { selector: "p" })).toBeDefined();
    expect(api.filters).toBeUndefined();
  });

  it("changes the order and turns one off", async () => {
    const api = installFakeApi({ mailboxes: [support], filters: two });
    renderApp("/settings/filters");
    fireEvent.click(await screen.findByRole("button", { name: "Move Two up" }, slow));
    await waitFor(() => {
      expect(api.filters?.filters.map(({ name }) => name)).toEqual(["Two", "One"]);
    });
    await waitFor(() => {
      expect(screen.getByRole<HTMLInputElement>("switch", { name: "Use One" }).disabled).toBe(
        false,
      );
    });
    fireEvent.click(screen.getByRole("switch", { name: "Use One" }));
    await waitFor(() => {
      expect(api.filters?.filters.map(({ enabled }) => enabled)).toEqual([true, false]);
    });
  });

  it("tells when someone else was first", async () => {
    const api = installFakeApi({ mailboxes: [support], filters: two });
    renderApp("/settings/filters");
    await screen.findByText("One", {}, slow);
    api.filters = { ...two, version: "9" };
    clickButton("Move One down");
    expect(await screen.findByText(/Someone else changed this/)).toBeDefined();
  });

  it("lets you turn off filters from another app", async () => {
    const otherScript = { name: "roundcube", enabled: true };
    const api = installFakeApi({ mailboxes: [support], filters: { ...two, otherScript } });
    renderApp("/settings/filters");
    fireEvent.click(await screen.findByRole("switch", { name: /from another app/ }, slow));
    await waitFor(() => {
      expect(api.filters?.otherScript?.enabled).toBe(false);
    });
  });

  it("explains what the mail server needs", async () => {
    installFakeApi({ mailboxes: [support], filterProblem: "UNREACHABLE" });
    renderApp("/settings/filters");
    expect(await screen.findByText(/ENABLE_MANAGESIEVE=1/, {}, slow)).toBeDefined();
  });

  it("only offers mailboxes you may change", async () => {
    installFakeApi({ mailboxes: [support], canManageSettings: false });
    renderApp("/settings/filters");
    expect(await screen.findByText(/There are no mailboxes/, {}, slow)).toBeDefined();
  });
});

describe("out of office", () => {
  it("saves a message with a period", async () => {
    const api = installFakeApi({ mailboxes: [support] });
    renderApp("/settings/out-of-office");
    fireEvent.click(await screen.findByLabelText("Send automatic answers", {}, slow));
    clickButton("Save");
    expect(await screen.findByText("Write a message first")).toBeDefined();

    fill("Message", "Back next week");
    fill("First day", "2026-12-24");
    fill("Last day", "2026-12-23");
    clickButton("Save");
    expect(await screen.findByText("The last day is before the first")).toBeDefined();

    fill("Last day", "2026-12-24");
    fill("Aliases", "info@example.com, sales@example.com");
    clickButton("Save");
    expect(await screen.findByText("Saved.")).toBeDefined();
    expect(api.filters?.autoReply).toEqual({
      enabled: true,
      subject: "",
      message: "Back next week",
      addresses: ["info@example.com", "sales@example.com"],
      days: 7,
      startsAt: new Date(2026, 11, 24).toISOString(),
      endsAt: new Date(2026, 11, 25).toISOString(),
    });
  });
});
