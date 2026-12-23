import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createAuthenticator } from "../../testing/authenticator.js";
import type { Connections } from "../../services.js";
import { createTestServer, testEnv } from "../../testing/test-server.js";
import {
  cookieHeader,
  createAdmin,
  jane,
  sessionEmail,
  signIn,
} from "../../testing/users-fixture.js";

let server: Awaited<ReturnType<typeof createTestServer>>;
let cookie: string;
let authenticator: ReturnType<typeof createAuthenticator>;

async function startServer(connections: Partial<Connections> = {}) {
  server = await createTestServer({}, testEnv, connections);
  await createAdmin(server);
  cookie = cookieHeader((await signIn(server.app)).headers["set-cookie"]);
  authenticator = createAuthenticator(testEnv.APP_URL);
}

async function getChallenge(kind: "register" | "authenticate", signedInCookie = "") {
  const response = await server.app.inject({
    method: "GET",
    url: `/api/auth/passkey/generate-${kind}-options`,
    headers: { cookie: signedInCookie },
  });
  return {
    status: response.statusCode,
    challenge: response.json<{ challenge: string }>().challenge,
    cookie: [signedInCookie, cookieHeader(response.headers["set-cookie"])].join("; "),
  };
}

function post(url: string, payload: object, withCookie: string) {
  return server.app.inject({
    method: "POST",
    url: `/api/auth/passkey/${url}`,
    payload,
    headers: { cookie: withCookie, origin: testEnv.APP_URL },
  });
}

async function addPasskey() {
  const options = await getChallenge("register", cookie);
  const response = authenticator.register(options.challenge);
  return post("verify-registration", { response, name: "Laptop" }, options.cookie);
}

async function signInWithPasskey(verified = true) {
  const options = await getChallenge("authenticate");
  const response = authenticator.signIn(options.challenge, verified);
  return post("verify-authentication", { response }, options.cookie);
}

beforeEach(async () => {
  await startServer();
});

afterEach(async () => {
  await server.app.close();
});

describe("passkeys", () => {
  it("signs you in without a password", async () => {
    expect((await addPasskey()).statusCode).toBe(200);

    const response = await signInWithPasskey();

    expect(response.statusCode).toBe(200);
    expect(await sessionEmail(server.app, cookieHeader(response.headers["set-cookie"]))).toBe(
      jane.email,
    );
  });

  it("emails you when one is added", async () => {
    await addPasskey();

    expect(server.emails.map((email) => email.subject)).toEqual([
      "A passkey was added to your Hamptermail account",
    ]);
  });

  it("still adds one when the email can't be sent", async () => {
    await server.app.close();
    await startServer({ mailer: { send: () => Promise.reject(new Error("mail server is down")) } });

    expect((await addPasskey()).statusCode).toBe(200);
    expect((await signInWithPasskey()).statusCode).toBe(200);
  });

  it("only lets you add one while signed in", async () => {
    expect((await getChallenge("register")).status).toBe(401);
  });

  it("refuses a device that didn't check it's you", async () => {
    await addPasskey();

    const response = await signInWithPasskey(false);

    expect(response.statusCode).toBeGreaterThanOrEqual(400);
    expect(await sessionEmail(server.app, cookieHeader(response.headers["set-cookie"]))).toBe(
      undefined,
    );
  });

  it("stops working once removed", async () => {
    const { id } = (await addPasskey()).json<{ id: string }>();

    expect((await post("delete-passkey", { id }, cookie)).statusCode).toBe(200);

    expect((await signInWithPasskey()).statusCode).toBe(401);
  });
});
