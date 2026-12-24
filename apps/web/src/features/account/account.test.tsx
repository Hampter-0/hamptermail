import type { Mailbox } from "@hamptermail/shared";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { testEmailCode } from "../../testing/fake-account.js";
import {
  clickButton,
  fill,
  installFakeApi,
  renderApp,
  slow,
  testPassword,
  testUser,
} from "../../testing/fake-api.js";

const makeSquare = vi.hoisted(() => vi.fn());
vi.mock("./make-square.js", () => ({ makeSquare }));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function pickPicture() {
  const file = new File(["x"], "me.png", { type: "image/png" });
  fireEvent.change(screen.getByLabelText("Picture"), { target: { files: [file] } });
}

describe("your account", () => {
  it("changes your name everywhere", async () => {
    installFakeApi();
    renderApp("/settings");
    await screen.findByRole("heading", { name: "Picture" }, slow);

    clickButton("Change your name");
    fill("Name", "Jane Smit");
    clickButton("Save");

    await vi.waitFor(() => {
      expect(screen.getByRole("button", { name: "Account menu" }).textContent).toContain(
        "Jane Smit",
      );
    });
  });

  it("asks for your password to change your address", async () => {
    installFakeApi();
    renderApp("/settings/account");
    await screen.findByText(testUser.email, {}, slow);

    clickButton("Change your email address");
    fill("New email address", "new@example.com");
    fill("Your password", "wrong");
    clickButton("Change address");
    expect((await screen.findByRole("alert")).textContent).toContain("not your password");
    fill("Your password", testPassword);
    clickButton("Change address");

    expect(await screen.findByText("new@example.com")).toBeDefined();
  });

  it("uploads and removes a picture", async () => {
    makeSquare.mockResolvedValue(new Blob(["small"], { type: "image/webp" }));
    const api = installFakeApi();
    renderApp("/settings/account");
    await screen.findByRole("heading", { name: "Picture" }, slow);

    pickPicture();
    await screen.findByRole("button", { name: "Remove" });
    expect(document.querySelector("img[src='/api/pictures/jane?v=1']")).not.toBeNull();

    clickButton("Remove");
    await vi.waitFor(() => {
      expect(screen.queryByRole("button", { name: "Remove" })).toBeNull();
    });
    expect(api.user.image).toBeNull();
  });

  it("says so when a file isn't a picture", async () => {
    makeSquare.mockRejectedValue(new Error("no"));
    installFakeApi();
    renderApp("/settings/account");
    await screen.findByRole("heading", { name: "Picture" }, slow);
    pickPicture();
    expect((await screen.findByRole("alert")).textContent).toContain("JPG, PNG or WebP");
  });
});

describe("codes by email", () => {
  it("turns on after the first code", async () => {
    installFakeApi();
    renderApp("/settings/security");
    await screen.findByRole("button", { name: "Get codes by email" }, slow);

    clickButton("Get codes by email");
    clickButton("Send code");
    await screen.findByLabelText("Code from the email");
    fill("Code from the email", "000000");
    clickButton("Turn on");
    expect(await screen.findByText("That code isn't right.")).toBeDefined();
    fill("Code from the email", testEmailCode);
    clickButton("Turn on");

    expect(await screen.findByText(`On, with codes sent to ${testUser.email}`)).toBeDefined();
    expect(screen.queryByRole("button", { name: /backup codes/i })).toBeNull();
  });

  it("warns when the codes would go to a mailbox in here", async () => {
    const own: Mailbox = { id: "own", address: testUser.email, displayName: "Jane", access: [] };
    installFakeApi({ mailboxes: [own] });
    renderApp("/settings/security");
    await screen.findByRole("button", { name: "Get codes by email" }, slow);
    clickButton("Get codes by email");
    expect((await screen.findByRole("alert")).textContent).toContain("in Hamptermail");
  });

  it("isn't offered when the server can't send email", async () => {
    installFakeApi({ canEmail: false });
    renderApp("/settings/security");
    expect(await screen.findByText(/an admin sets SMTP_HOST/, {}, slow)).toBeDefined();
    expect(screen.queryByRole("button", { name: "Get codes by email" })).toBeNull();
  });

  it("sends a code when you sign in", async () => {
    const api = installFakeApi({
      signedIn: false,
      twoFactorEnabled: true,
      twoFactorMethod: "email",
    });
    renderApp("/login");
    await screen.findByLabelText("Email", {}, slow);
    fill("Email", testUser.email);
    fill("Password", testPassword);
    clickButton("Sign in");

    await screen.findByLabelText("Code from your email");
    expect(api.codesSent).toBe(1);
    clickButton("Send a new code");
    expect(api.codesSent).toBe(2);
    fill("Code from your email", testEmailCode);
    clickButton("Verify");
    expect(await screen.findByRole("button", { name: "Account menu" }, slow)).toBeDefined();
  });
});
