import { startAuthentication } from "@simplewebauthn/browser";
import { cleanup, screen } from "@testing-library/react";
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
  startAuthentication: vi.fn(() => Promise.resolve({ id: "passkey" })),
}));

async function enterPassword() {
  await screen.findByRole("heading", { name: "Sign in to Hamptermail" }, slow);
  fill("Email", "jane@example.com");
  fill("Password", testPassword);
  clickButton("Sign in");
  await screen.findByRole("heading", { name: "Two-step verification" });
}

function home() {
  return screen.findByRole("heading", { name: "Hi Jane Doe" }, slow);
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("signing in with two-step verification", () => {
  it("asks for a code after the password", async () => {
    installFakeApi({ signedIn: false, twoFactorEnabled: true });
    renderApp("/");
    await enterPassword();

    fill("Code from your authenticator app", "000000");
    clickButton("Verify");
    expect(await screen.findByText("That code isn't right.")).toBeDefined();

    fill("Code from your authenticator app", testCode);
    clickButton("Verify");
    expect(await home()).toBeDefined();
  });

  it("takes a backup code instead", async () => {
    installFakeApi({ signedIn: false, twoFactorEnabled: true });
    renderApp("/");
    await enterPassword();

    clickButton("Use a backup code");
    fill("Backup code", testBackupCode);
    clickButton("Verify");

    expect(await home()).toBeDefined();
  });
});

describe("signing in with a passkey", () => {
  it("skips the password and the code", async () => {
    installFakeApi({ signedIn: false, twoFactorEnabled: true });
    renderApp("/");
    await screen.findByRole("heading", { name: "Sign in to Hamptermail" }, slow);

    clickButton("Sign in with a passkey");

    expect(await home()).toBeDefined();
  });

  it("says when it didn't work, such as after cancelling", async () => {
    vi.mocked(startAuthentication).mockRejectedValueOnce(new Error("cancelled"));
    installFakeApi({ signedIn: false });
    renderApp("/login");
    await screen.findByRole("heading", { name: "Sign in to Hamptermail" }, slow);

    clickButton("Sign in with a passkey");

    expect((await screen.findByRole("alert")).textContent).toContain("didn't work");
  });
});
