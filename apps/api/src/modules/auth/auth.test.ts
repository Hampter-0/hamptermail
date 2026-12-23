import type { FastifyInstance } from "fastify";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createTestServer } from "../../testing/test-server.js";
import {
  cookieHeader,
  createAdmin,
  jane,
  sessionEmail,
  signIn,
} from "../../testing/users-fixture.js";
import type { Email } from "../email/mailer.js";

let app: FastifyInstance;
let emails: Email[];

beforeEach(async () => {
  const server = await createTestServer();
  app = server.app;
  emails = server.emails;
  await createAdmin(server);
});

afterEach(async () => {
  await app.close();
});

describe("auth", () => {
  it("signs in with email and password", async () => {
    const response = await signIn(app);

    expect(response.statusCode).toBe(200);
    expect(await sessionEmail(app, cookieHeader(response.headers["set-cookie"]))).toBe(jane.email);
  });

  it("rejects a wrong password", async () => {
    const response = await signIn(app, "wrong-password-123");

    expect(response.statusCode).toBe(401);
    expect(response.headers["set-cookie"]).toBeUndefined();
  });

  it("does not allow open sign-up", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/api/auth/sign-up/email",
      payload: { name: "John Doe", email: "john@example.com", password: "another-password-1" },
    });

    expect(response.statusCode).toBe(400);
  });

  it("ends the session on sign-out", async () => {
    const cookie = cookieHeader((await signIn(app)).headers["set-cookie"]);

    await app.inject({ method: "POST", url: "/api/auth/sign-out", headers: { cookie } });

    expect(await sessionEmail(app, cookie)).toBeUndefined();
  });

  it("emails you when a new browser signs in, but not for one it knows", async () => {
    const cookie = cookieHeader((await signIn(app)).headers["set-cookie"]);
    await signIn(app, jane.password, cookie);
    expect(emails).toHaveLength(0);

    await signIn(app);

    expect(emails.map((email) => email.subject)).toEqual([
      "New sign-in to your Hamptermail account",
    ]);
  });

  it("does not believe a visitor's own x-forwarded-for header", async () => {
    await signIn(app);
    await app.inject({
      method: "POST",
      url: "/api/auth/sign-in/email",
      payload: { email: jane.email, password: jane.password },
      headers: { "x-forwarded-for": "203.0.113.9" },
    });

    expect(emails[0]?.text).toContain("IP address: 127.0.0.1");
  });
});
