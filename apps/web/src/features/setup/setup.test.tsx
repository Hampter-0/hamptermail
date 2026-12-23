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

async function enterCode() {
  await screen.findByLabelText("Setup code", {}, slow);
  fill("Setup code", "ABCD-EFGH-JKMN");
  clickButton("Continue");
  await screen.findByRole("heading", { name: "Create your admin account" });
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("setup wizard", () => {
  it("sends a fresh install to the setup page", async () => {
    installFakeApi({ setupRequired: true, signedIn: false });
    renderApp("/");

    expect(await screen.findByRole("heading", { name: "Set up Hamptermail" }, slow)).toBeDefined();
  });

  it("is not reachable once setup is complete", async () => {
    installFakeApi();
    renderApp("/setup");

    expect(await screen.findByRole("heading", { name: "Hi Jane Doe" }, slow)).toBeDefined();
  });

  it("shows field errors before sending anything", async () => {
    const api = installFakeApi({ setupRequired: true, signedIn: false });
    renderApp("/setup");
    await enterCode();

    clickButton("Create account");

    expect(await screen.findByText("Enter your name")).toBeDefined();
    expect(api.requests.some((request) => request.route === "POST /api/setup")).toBe(false);
  });

  it("creates the admin, signs in and opens the app", async () => {
    const api = installFakeApi({ setupRequired: true, signedIn: false });
    renderApp("/setup");
    await enterCode();

    fill("Your name", "Jane Doe");
    fill("Email", "jane@example.com");
    fill("Password", testPassword);
    clickButton("Create account");

    expect(await screen.findByRole("heading", { name: "Hi Jane Doe" }, slow)).toBeDefined();
    expect(api.requests.find((request) => request.route === "POST /api/setup")?.body).toEqual({
      code: "ABCD-EFGH-JKMN",
      name: "Jane Doe",
      email: "jane@example.com",
      password: testPassword,
    });
  });
});
