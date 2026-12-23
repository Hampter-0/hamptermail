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

const newPassword = "a-brand-new-password";

let app: FastifyInstance;
let emails: Email[];

function post(url: string, payload: object) {
  return app.inject({ method: "POST", url, payload });
}

async function requestReset() {
  await post("/api/auth/request-password-reset", { email: jane.email });
  const link = /reset-password\?token=([\w-]+)/.exec(emails.at(-1)?.text ?? "");
  return link?.[1] ?? "";
}

beforeEach(async () => {
  const server = await createTestServer();
  app = server.app;
  emails = server.emails;
  await createAdmin(server);
});

afterEach(async () => {
  await app.close();
});

describe("password reset", () => {
  it("emails a reset link to the web app", async () => {
    const token = await requestReset();

    expect(token).not.toBe("");
    expect(emails[0]?.to).toBe(jane.email);
    expect(emails[0]?.subject).toBe("Reset your Hamptermail password");
    expect(emails[0]?.html).toContain(`/reset-password?token=${token}`);
  });

  it("sets the new password, signs out other sessions and sends a notice", async () => {
    const cookie = cookieHeader((await signIn(app)).headers["set-cookie"]);
    const token = await requestReset();

    const reset = await post("/api/auth/reset-password", { token, newPassword });

    expect(reset.statusCode).toBe(200);
    expect(await sessionEmail(app, cookie)).toBeUndefined();
    expect((await signIn(app)).statusCode).toBe(401);
    expect((await signIn(app, newPassword)).statusCode).toBe(200);
    expect(emails.map((email) => email.subject)).toContain("Your Hamptermail password was changed");
  });

  it("does not reveal whether an email address has an account", async () => {
    const response = await post("/api/auth/request-password-reset", {
      email: "nobody@example.com",
    });

    expect(response.statusCode).toBe(200);
    expect(emails).toHaveLength(0);
  });

  it("rejects a reused token", async () => {
    const token = await requestReset();
    await post("/api/auth/reset-password", { token, newPassword });

    const reused = await post("/api/auth/reset-password", {
      token,
      newPassword: "yet-another-one",
    });

    expect(reused.statusCode).toBe(400);
  });
});
