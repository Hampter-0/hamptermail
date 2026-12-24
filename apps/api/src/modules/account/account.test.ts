import type { Account } from "@hamptermail/shared";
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

const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);

let server: Awaited<ReturnType<typeof createTestServer>>;
let cookie: string;

type Method = "GET" | "POST" | "PUT" | "DELETE";

async function send(method: Method, url: string, payload?: object, withCookie = cookie) {
  return server.app.inject({ method, url, payload, headers: { cookie: withCookie } });
}

function putPicture(payload: Buffer) {
  return server.app.inject({
    method: "PUT",
    url: "/api/account/picture",
    payload,
    headers: { cookie, "content-type": "image/png" },
  });
}

async function user() {
  const response = await send("GET", "/api/auth/get-session");
  return response.json<{ user: { name: string; email: string; image: string | null } }>().user;
}

function lastCode() {
  return /\b\d{6}\b/.exec(server.emails.at(-1)?.text ?? "")?.[0] ?? "";
}

async function turnOnEmailCodes() {
  await send("POST", "/api/auth/two-factor/send-otp", {});
  const on = await send("POST", "/api/auth/two-factor/verify-otp", { code: lastCode() });
  expect(on.statusCode).toBe(200);
  cookie = mergeCookies(cookie, on.headers["set-cookie"]);
}

beforeEach(async () => {
  server = await createTestServer();
  await createAdmin(server);
  cookie = cookieHeader((await signIn(server.app)).headers["set-cookie"]);
});

afterEach(async () => {
  await server.app.close();
});

describe("your account", () => {
  it("changes your name", async () => {
    expect((await send("PUT", "/api/account/name", { name: "Jane" })).statusCode).toBe(204);
    expect((await user()).name).toBe("Jane");
  });

  it("changes your address with your password, and tells the old one", async () => {
    const email = "new@example.com";
    const wrong = await send("PUT", "/api/account/email", { email, password: "nope" });
    expect(wrong.json()).toMatchObject({ code: "INVALID_PASSWORD" });

    const changed = await send("PUT", "/api/account/email", { email, password: jane.password });
    expect(changed.statusCode).toBe(204);
    expect((await user()).email).toBe(email);
    expect(server.emails.at(-1)).toMatchObject({ to: jane.email });
  });

  it("stops guessing the password", async () => {
    const guess = () =>
      send("PUT", "/api/account/email", { email: "new@example.com", password: "nope" });
    for (let tries = 0; tries < 5; tries += 1) {
      await guess();
    }
    expect((await guess()).json()).toMatchObject({ code: "TOO_MANY_TRIES" });
  });

  it("doesn't take someone else's address", async () => {
    await send("POST", "/api/users", { name: "Sam", email: "sam@example.com", role: "user" });
    const input = { email: "sam@example.com", password: jane.password };
    expect((await send("PUT", "/api/account/email", input)).json()).toMatchObject({
      code: "EMAIL_TAKEN",
    });
  });

  it("keeps, shows and removes a picture", async () => {
    expect((await putPicture(png)).statusCode).toBe(204);
    const { image } = await user();
    const shown = await send("GET", image ?? "");
    expect(shown.headers["content-type"]).toBe("image/png");
    expect(shown.rawPayload).toEqual(png);
    expect((await send("GET", image ?? "", undefined, "")).statusCode).toBe(401);

    expect((await send("DELETE", "/api/account/picture")).statusCode).toBe(204);
    expect((await user()).image).toBeNull();
    expect((await send("GET", image ?? "")).statusCode).toBe(404);
  });

  it("only takes real, small pictures, and never an address elsewhere", async () => {
    expect((await putPicture(Buffer.from("<svg onload=alert(1)>"))).statusCode).toBe(422);
    expect((await putPicture(Buffer.concat([png, Buffer.alloc(500_000)]))).statusCode).toBe(413);
    await send("POST", "/api/auth/update-user", { image: "https://example.org/track.png" });
    expect((await user()).image).toBeNull();
  });
});

describe("codes by email", () => {
  it("turns on once a code arrives, and then asks for one", async () => {
    await turnOnEmailCodes();
    expect((await send("GET", "/api/account")).json<Account>()).toEqual({
      canEmail: true,
      twoFactorMethod: "email",
    });

    const attempt = await signIn(server.app);
    expect(attempt.json()).toMatchObject({ twoFactorRedirect: true, twoFactorMethods: ["otp"] });
    const half = cookieHeader(attempt.headers["set-cookie"]);
    expect(await sessionEmail(server.app, half)).toBeUndefined();
    await send("POST", "/api/auth/two-factor/send-otp", {}, half);
    const code = lastCode();
    const wrong = await send("POST", "/api/auth/two-factor/verify-otp", { code: "x" }, half);
    expect(wrong.statusCode).toBe(401);
    const right = await send("POST", "/api/auth/two-factor/verify-otp", { code }, half);
    expect(await sessionEmail(server.app, cookieHeader(right.headers["set-cookie"]))).toBe(
      jane.email,
    );
  });

  it("keeps the address codes go to", async () => {
    await turnOnEmailCodes();
    const input = { email: "new@example.com", password: jane.password };
    expect((await send("PUT", "/api/account/email", input)).json()).toMatchObject({
      code: "USES_EMAIL_CODES",
    });
  });

  it("aren't a way around an authenticator app", async () => {
    const setup = await send("POST", "/api/auth/two-factor/enable", {
      password: jane.password,
      method: "totp",
    });
    const { totpURI } = setup.json<{ totpURI: string }>();
    await send("POST", "/api/auth/two-factor/verify-totp", { code: currentTotp(totpURI) });

    const half = cookieHeader((await signIn(server.app)).headers["set-cookie"]);
    const before = server.emails.length;
    await send("POST", "/api/auth/two-factor/send-otp", {}, half);
    expect(server.emails).toHaveLength(before);
  });
});
