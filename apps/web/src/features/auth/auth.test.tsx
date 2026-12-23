import { fireEvent, cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  clickButton,
  fill,
  installFakeApi,
  renderApp,
  slow,
  testPassword,
} from "../../testing/fake-api.js";

async function signInWith(password: string) {
  await screen.findByRole("heading", { name: "Sign in to Hamptermail" }, slow);
  fill("Email", "jane@example.com");
  fill("Password", password);
  clickButton("Sign in");
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("signing in", () => {
  it("sends signed-out visitors to the login page and back after signing in", async () => {
    installFakeApi({ signedIn: false });
    const router = renderApp("/?from=test");

    await signInWith(testPassword);

    expect(await screen.findByRole("heading", { name: "Hi Jane Doe" }, slow)).toBeDefined();
    expect(router.state.location.href).toBe("/?from=test");
  });

  it("shows an error for a wrong password", async () => {
    installFakeApi({ signedIn: false });
    renderApp("/login");

    await signInWith("wrong-password");

    expect((await screen.findByRole("alert")).textContent).toBe("Incorrect email or password.");
  });

  it("ignores redirects to other sites", async () => {
    installFakeApi({ signedIn: false });
    const router = renderApp("/login?redirect=//evil.example.com");

    await signInWith(testPassword);

    await screen.findByRole("heading", { name: "Hi Jane Doe" }, slow);
    expect(router.state.location.pathname).toBe("/");
  });

  it("signs out", async () => {
    const api = installFakeApi();
    renderApp("/");
    await screen.findByRole("heading", { name: "Hi Jane Doe" }, slow);

    fireEvent.keyDown(screen.getByRole("button", { name: "Account menu" }), { key: "Enter" });
    fireEvent.click(await screen.findByRole("menuitem", { name: "Sign out" }));

    expect(
      await screen.findByRole("heading", { name: "Sign in to Hamptermail" }, slow),
    ).toBeDefined();
    expect(api.signedIn).toBe(false);
  });
});

describe("password reset", () => {
  it("asks for a reset link", async () => {
    const api = installFakeApi({ signedIn: false });
    renderApp("/forgot-password");
    await screen.findByLabelText("Email", {}, slow);

    fill("Email", "Jane@Example.com");
    clickButton("Send reset link");

    expect(await screen.findByRole("heading", { name: "Check your email" })).toBeDefined();
    expect(api.requests.at(-1)?.body).toEqual({ email: "jane@example.com" });
  });

  it("sets a new password with a valid link", async () => {
    installFakeApi({ signedIn: false });
    renderApp("/reset-password?token=valid-token");
    await screen.findByLabelText("New password", {}, slow);

    fill("New password", testPassword);
    fill("Confirm new password", "something-else");
    clickButton("Set new password");
    expect(await screen.findByText("Passwords don't match")).toBeDefined();

    fill("Confirm new password", testPassword);
    clickButton("Set new password");
    expect(await screen.findByRole("heading", { name: "Password changed" })).toBeDefined();
  });

  it("says when the link is no longer valid", async () => {
    installFakeApi({ signedIn: false });
    renderApp("/reset-password?token=old-token");
    await screen.findByLabelText("New password", {}, slow);

    fill("New password", testPassword);
    fill("Confirm new password", testPassword);
    clickButton("Set new password");

    expect(await screen.findByRole("heading", { name: "Link expired" })).toBeDefined();
  });
});
