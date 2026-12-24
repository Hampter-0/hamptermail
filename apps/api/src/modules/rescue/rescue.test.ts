import { twoFactor } from "@hamptermail/db";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createTestServer } from "../../testing/test-server.js";
import { currentTotp } from "../../testing/totp.js";
import {
  cookieHeader,
  createAdmin,
  jane,
  sessionEmail,
  signIn,
} from "../../testing/users-fixture.js";
import { createInviteLinks } from "../users/invite-link.js";
import { createRescueRepository } from "./rescue.repository.js";
import { createCommands } from "./run-command.js";

let server: Awaited<ReturnType<typeof createTestServer>>;
let run: ReturnType<typeof createCommands>;
let cookie: string;

function post(url: string, payload: object, withCookie = "") {
  return server.app.inject({ method: "POST", url, payload, headers: { cookie: withCookie } });
}

async function useApp() {
  const setup = await post(
    "/api/auth/two-factor/enable",
    { password: jane.password, method: "totp" },
    cookie,
  );
  const { totpURI } = setup.json<{ totpURI: string }>();
  const on = await post("/api/auth/two-factor/verify-totp", { code: currentTotp(totpURI) }, cookie);
  cookie = cookieHeader(on.headers["set-cookie"]);
}

beforeEach(async () => {
  server = await createTestServer();
  await createAdmin(server);
  cookie = cookieHeader((await signIn(server.app)).headers["set-cookie"]);
  run = createCommands({
    repository: createRescueRepository(server.db),
    createPasswordLink: createInviteLinks(server.services.auth, "https://mail.example.com", 1),
  });
});

afterEach(async () => {
  await server.app.close();
});

describe("getting back in from the server", () => {
  it("turns off two-step verification, with the app's secret", async () => {
    await useApp();
    expect((await run(["users"])).text).toContain("2FA on");

    expect((await run(["disable-2fa", "Jane@Example.com"])).ok).toBe(true);
    expect((await signIn(server.app)).json()).not.toHaveProperty("twoFactorRedirect");
    expect(await server.db.select().from(twoFactor)).toEqual([]);
  });

  it("resets everything and gives a link that works", async () => {
    await useApp();
    const { text } = await run(["reset", jane.email]);
    expect(await sessionEmail(server.app, cookie)).toBeUndefined();

    const token = /https:\/\/mail\.example\.com\/reset-password\?token=(\S+)/.exec(text)?.[1];
    const newPassword = "another-good-password";
    const reset = await post("/api/auth/reset-password", { token, newPassword });
    expect(reset.statusCode).toBe(200);
    const signedIn = await signIn(server.app, newPassword);
    const newCookie = cookieHeader(signedIn.headers["set-cookie"]);
    expect(await sessionEmail(server.app, newCookie)).toBe(jane.email);
  });

  it("only gives a link when it's just the password", async () => {
    expect((await run(["reset-password", jane.email])).text).toContain("/reset-password?token=");
    expect(await sessionEmail(server.app, cookie)).toBe(jane.email);
  });

  it("makes someone an admin", async () => {
    const sam = { name: "Sam", email: "sam@example.com", role: "user" };
    await server.app.inject({
      method: "POST",
      url: "/api/users",
      payload: sam,
      headers: { cookie },
    });
    await run(["make-admin", sam.email]);
    expect((await run(["users"])).text).toContain("sam@example.com  Sam (admin)");
  });

  it("explains itself when something is missing", async () => {
    expect(await run([])).toMatchObject({ ok: true });
    expect(await run(["reset"])).toMatchObject({ ok: false });
    expect(await run(["reset", "nobody@example.com"])).toMatchObject({ ok: false });
    expect(await run(["explode"])).toMatchObject({ ok: false });
  });
});
