import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { clickButton, fill, installFakeApi, renderApp, slow } from "../../testing/fake-api.js";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("preferences", () => {
  it("saves every change right away", async () => {
    const api = installFakeApi({ preferences: { afterMove: "next" } });
    renderApp("/settings/preferences");
    const afterMove = await screen.findByLabelText<HTMLSelectElement>(
      "After you move or delete a message",
      {},
      slow,
    );
    expect(afterMove.value).toBe("next");

    fill("Mark a message as read", "later");
    fireEvent.click(screen.getByRole("switch", { name: "Use shortcuts" }));
    await waitFor(() => {
      expect(api.preferences).toEqual({ afterMove: "next", markRead: "later", shortcuts: false });
    });
  });

  it("puts it back when saving fails", async () => {
    installFakeApi({ preferenceProblem: true });
    renderApp("/settings/preferences");
    const shortcuts = await screen.findByRole<HTMLInputElement>(
      "switch",
      { name: "Use shortcuts" },
      slow,
    );
    fireEvent.click(shortcuts);
    expect(await screen.findByText("Could not save that. Try again.")).toBeDefined();
    await waitFor(() => {
      expect(shortcuts.checked).toBe(true);
    });
  });

  it("forgets a sender whose images you always saw", async () => {
    const api = installFakeApi({
      preferences: { imageSenders: ["a@shop.example", "b@shop.example"] },
    });
    renderApp("/settings/preferences");
    fireEvent.click(await screen.findByRole("button", { name: "Remove a@shop.example" }, slow));
    await waitFor(() => {
      expect(api.preferences.imageSenders).toEqual(["b@shop.example"]);
    });
    expect(screen.queryByText("a@shop.example")).toBeNull();
  });

  it("lists the shortcuts", async () => {
    installFakeApi();
    renderApp("/settings/preferences");
    await screen.findByText("Keyboard shortcuts", {}, slow);
    clickButton("Show shortcuts");
    expect(await screen.findByText("Next message")).toBeDefined();
  });
});
