import { cleanup, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  clickButton,
  fill,
  installFakeApi,
  renderApp,
  slow,
  testPassword,
} from "../../testing/fake-api.js";
import { testBackupCode, testCode } from "../../testing/fake-security.js";

vi.mock("@simplewebauthn/browser", () => ({
  browserSupportsWebAuthn: () => true,
  startRegistration: () => Promise.resolve({ id: "passkey" }),
}));

async function openSecurity(state: Parameters<typeof installFakeApi>[0] = {}) {
  const api = installFakeApi(state);
  renderApp("/settings/security");
  await screen.findByRole("heading", { name: "Two-step verification" }, slow);
  return api;
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("security settings", () => {
  it("has its own tab under settings", async () => {
    installFakeApi();
    renderApp("/settings/security");

    const tab = await screen.findByRole("link", { name: "Security" }, slow);
    await waitFor(() => {
      expect(tab.getAttribute("data-status")).toBe("active");
    });
  });

  it("sets up an authenticator app and shows the backup codes", async () => {
    await openSecurity();

    clickButton("Set up authenticator app");
    fill("Your password", testPassword);
    clickButton("Continue");
    await screen.findByLabelText("Code from the app");
    fill("Code from the app", testCode);
    clickButton("Turn on");

    expect(await screen.findByText(testBackupCode)).toBeDefined();
    clickButton("I saved them");
    expect(await screen.findByText("On, with an authenticator app")).toBeDefined();
  });

  it("only turns two-step verification off with the right password", async () => {
    const api = await openSecurity({ twoFactorEnabled: true });

    clickButton("Turn off");
    fill("Your password", "wrong-password");
    clickButton("Turn off");
    expect(await screen.findByText("That's not your password.")).toBeDefined();

    fill("Your password", testPassword);
    clickButton("Turn off");
    expect(
      await screen.findByRole("button", { name: "Set up authenticator app" }, slow),
    ).toBeDefined();
    expect(api.twoFactorEnabled).toBe(false);
  });

  it("adds and removes a passkey", async () => {
    await openSecurity();

    clickButton("Add passkey");
    expect(await screen.findByText(/Give it a name/)).toBeDefined();
    fill("Passkey name", "Work laptop");
    clickButton("Add passkey");
    await screen.findByText("Work laptop", {}, slow);

    clickButton("Remove Work laptop");
    clickButton("Remove passkey");
    await waitFor(() => {
      expect(screen.queryByText("Work laptop")).toBeNull();
    }, slow);
  });

  it("changes your password", async () => {
    await openSecurity();

    fill("Current password", "wrong-password");
    fill("New password", "a-brand-new-password");
    fill("Confirm new password", "a-brand-new-password");
    clickButton("Change password");
    expect(await screen.findByText("That's not your current password")).toBeDefined();

    fill("Current password", testPassword);
    clickButton("Change password");
    expect((await screen.findByRole("status")).textContent).toBe("Password changed.");
  });
});
