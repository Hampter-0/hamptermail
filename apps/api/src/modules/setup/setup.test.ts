import { user, type Database } from "@hamptermail/db";
import type { FastifyInstance } from "fastify";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createTestServer, testEnv } from "../../testing/test-server.js";
import { jane, signIn } from "../../testing/users-fixture.js";

const SETUP_TOKEN = "hampter-setup-code";
const input = { code: SETUP_TOKEN, ...jane, email: "Jane@Example.com" };

let app: FastifyInstance;
let db: Database;

function post(url: string, payload: object) {
  return app.inject({ method: "POST", url, payload });
}

beforeEach(async () => {
  const server = await createTestServer({}, { ...testEnv, SETUP_TOKEN });
  app = server.app;
  db = server.db;
});

afterEach(async () => {
  await app.close();
});

describe("setup", () => {
  it("reports that setup is required on a fresh install", async () => {
    const response = await app.inject({ method: "GET", url: "/api/setup" });

    expect(response.json<unknown>()).toEqual({ required: true });
  });

  it("checks the setup code", async () => {
    const valid = await post("/api/setup/verify", { code: SETUP_TOKEN });
    const invalid = await post("/api/setup/verify", { code: "wrong-code" });

    expect(valid.statusCode).toBe(204);
    expect(invalid.statusCode).toBe(401);
  });

  it("creates an admin who can sign in", async () => {
    const response = await post("/api/setup", input);

    expect(response.statusCode).toBe(201);
    const [admin] = await db.select().from(user);
    expect(admin).toMatchObject({ email: "jane@example.com", role: "admin" });
    expect((await signIn(app)).statusCode).toBe(200);
  });

  it("rejects a wrong code without creating anything", async () => {
    const response = await post("/api/setup", { ...input, code: "wrong-code" });

    expect(response.statusCode).toBe(401);
    expect(await db.select().from(user)).toHaveLength(0);
  });

  it("rejects invalid input", async () => {
    const response = await post("/api/setup", { ...input, password: "short" });

    expect(response.statusCode).toBe(400);
  });

  it("is closed for good once setup is complete", async () => {
    await post("/api/setup", input);

    const status = await app.inject({ method: "GET", url: "/api/setup" });
    const again = await post("/api/setup", { ...input, email: "john@example.com" });

    expect(status.json<unknown>()).toEqual({ required: false });
    expect(again.statusCode).toBe(404);
    expect(await db.select().from(user)).toHaveLength(1);
  });
});
