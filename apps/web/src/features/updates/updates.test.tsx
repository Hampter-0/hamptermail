import { UPDATE_COMMAND } from "@hamptermail/shared";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { clickButton, installFakeApi, renderApp, slow } from "../../testing/fake-api.js";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("updates", () => {
  it("shows an admin that there is a new version, and copies the command", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal(
      "navigator",
      Object.assign(Object.create(navigator), { clipboard: { writeText } }),
    );
    installFakeApi({ newerVersion: "0.15.0" });
    renderApp("/settings/updates");

    await screen.findByText("Version 0.15.0 is available", {}, slow);
    expect(screen.getByRole("link", { name: "Update to 0.15.0" })).toBeDefined();
    clickButton("Copy update command");

    expect(await screen.findByRole("button", { name: "Copied" })).toBeDefined();
    expect(writeText).toHaveBeenCalledWith(UPDATE_COMMAND);
  });

  it("looks again when you ask", async () => {
    const api = installFakeApi();
    renderApp("/settings/updates");
    await screen.findByText("You have the latest version.", {}, slow);
    expect(screen.queryByRole("link", { name: /Update to/ })).toBeNull();

    api.newerVersion = "0.15.0";
    clickButton("Check now");

    expect(await screen.findByText("Version 0.15.0 is available")).toBeDefined();
  });

  it("says nothing to people who can't update", async () => {
    const api = installFakeApi({ role: "user", newerVersion: "0.15.0" });
    renderApp("/settings/updates");

    await screen.findByRole("heading", { name: "Picture" }, slow);
    expect(screen.queryByRole("link", { name: /Update/ })).toBeNull();
    expect(api.requests.map(({ route }) => route)).not.toContain("GET /api/updates");
  });
});
