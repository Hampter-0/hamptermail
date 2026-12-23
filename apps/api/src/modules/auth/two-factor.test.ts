import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createTestServer } from "../../testing/test-server.js";
import { currentTotp } from "../../testing/totp.js";
import {
  cookieHeader,
  createAdmin,
  jane,
  mergeCookies,
  sessionEmail,
  signIn,
} from "../../testing/users-fixture.js";

let server: Awaited<ReturnType<typeof createTestServer>>;
let cookie: string;

function post(path: string, payload: object, withCookie = cookie) {
  return server.app.inject({
    method: "POST",
    url: `/api/auth/${path}`,
    payload,
    headers: { cookie: withCookie },
  });
}

async function startSetup() {
  const response = await post("two-factor/enable", { password: jane.password, method: "totp" });
  return response.json<{ totpURI: string; backupCodes: string[] }>();
}

async function turnOn() {
  const setup = await startSetup();
  const verified = await post("two-factor/verify-totp", { code: currentTotp(setup.totpURI) });
  // Turning it on replaces the session, like a fresh sign-in would.
  cookie = mergeCookies(cookie, verified.headers["set-cookie"]);
  return setup;
}

// With two-step verification on, the cookie only lets you enter a code.
async function enterPassword() {
  const response = await signIn(server.app);
  return {
    needsCode: response.json<{ twoFactorRedirect?: boolean }>().twoFactorRedirect === true,
    cookie: cookieHeader(response.headers["set-cookie"]),
  };
}

beforeEach(async () => {
  server = await createTestServer();
  await createAdmin(server);
  cookie = cookieHeader((await signIn(server.app)).headers["set-cookie"]);
});

afterEach(async () => {
  await server.app.close();
});

describe("two-step verification", () => {
  it("only turns on once the authenticator app proves it works", async () => {
    await startSetup();
    expect((await enterPassword()).needsCode).toBe(false);

    await turnOn();
    expect((await enterPassword()).needsCode).toBe(true);
  });

  it("signs you in with a code, not with the password alone", async () => {
    const { totpURI } = await turnOn();
    const attempt = await enterPassword();
    expect(await sessionEmail(server.app, attempt.cookie)).toBeUndefined();

    const wrong = await post("two-factor/verify-totp", { code: "000000" }, attempt.cookie);
    const right = await post(
      "two-factor/verify-totp",
      { code: currentTotp(totpURI) },
      attempt.cookie,
    );

    expect(wrong.statusCode).toBe(401);
    expect(await sessionEmail(server.app, cookieHeader(right.headers["set-cookie"]))).toBe(
      jane.email,
    );
  });

  it("accepts each backup code only once", async () => {
    const { backupCodes } = await turnOn();
    const code = backupCodes[0] ?? "";

    const first = await enterPassword();
    const used = await post("two-factor/verify-backup-code", { code }, first.cookie);
    const second = await enterPassword();
    const reused = await post("two-factor/verify-backup-code", { code }, second.cookie);

    expect(used.statusCode).toBe(200);
    expect(reused.statusCode).toBe(401);
  });

  it("needs your password to turn off, and emails you", async () => {
    await turnOn();

    const wrong = await post("two-factor/disable", { password: "nope-nope-nope" });
    const right = await post("two-factor/disable", { password: jane.password });

    expect(wrong.statusCode).toBe(400);
    expect(right.statusCode).toBe(200);
    expect(server.emails.at(-1)?.subject).toBe(
      "Two-step verification is off for your Hamptermail account",
    );
    expect((await enterPassword()).needsCode).toBe(false);
  });
});

describe("changing your password", () => {
  it("signs out other browsers and emails you", async () => {
    const other = cookieHeader((await signIn(server.app)).headers["set-cookie"]);

    const response = await post("change-password", {
      currentPassword: jane.password,
      newPassword: "a-brand-new-password",
      revokeOtherSessions: true,
    });

    expect(response.statusCode).toBe(200);
    expect(await sessionEmail(server.app, other)).toBeUndefined();
    expect(server.emails.at(-1)?.subject).toBe("Your Hamptermail password was changed");
    expect((await signIn(server.app, "a-brand-new-password")).statusCode).toBe(200);
  });
});
