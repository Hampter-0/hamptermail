import { UPDATE_COMMAND, type UpdateStatus } from "@hamptermail/shared";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { APP_VERSION } from "../../config/version.js";
import { createClient, type Client } from "../../testing/admin-client.js";
import { createTestServer, testEnv } from "../../testing/test-server.js";
import { createAdmin, jane } from "../../testing/users-fixture.js";
import type { Email } from "../email/mailer.js";
import { createFindLatestVersion, type FindLatestVersion } from "./find-latest-version.js";
import { isNewer } from "./is-newer.js";

const findLatestVersion = vi.fn<FindLatestVersion>();
const send = vi.fn<(email: Email) => Promise<void>>();
let server: Awaited<ReturnType<typeof createTestServer>>;
let admin: Client;

beforeEach(async () => {
  findLatestVersion.mockReset().mockResolvedValue("99.0.0");
  send.mockReset().mockResolvedValue(undefined);
  server = await createTestServer({}, testEnv, { findLatestVersion, mailer: { send } });
  await createAdmin(server);
  admin = await createClient(server.app, jane.email, jane.password);
  // Signing in sends an email as well.
  send.mockClear();
});

afterEach(async () => {
  await server.app.close();
});

function status() {
  return admin.get<UpdateStatus>("/api/updates");
}

describe("updates", () => {
  it("emails an admin once about each version", async () => {
    await server.services.updates.run();
    await server.services.updates.run();

    expect(send).toHaveBeenCalledTimes(1);
    const email = send.mock.calls[0]?.[0];
    expect(email?.to).toBe(jane.email);
    expect(email?.subject).toContain("99.0.0");
    expect(email?.text).toContain(UPDATE_COMMAND);
    expect(email?.html).toContain("/settings/updates");

    findLatestVersion.mockResolvedValue("99.1.0");
    await server.services.updates.run();
    expect(send).toHaveBeenCalledTimes(2);
  });

  it("tries again when the email couldn't be sent", async () => {
    send.mockRejectedValueOnce(new Error("mail server is down"));
    await server.services.updates.run();
    await server.services.updates.run();
    await server.services.updates.run();

    expect(send).toHaveBeenCalledTimes(2);
  });

  it("only emails admins who accepted their invite", async () => {
    await admin.send("POST", "/api/users", { name: "Sam", email: "sam@example.com", role: "user" });
    await admin.send("POST", "/api/users", {
      name: "Kim",
      email: "kim@example.com",
      role: "admin",
    });
    send.mockClear();
    await server.services.updates.run();

    expect(send.mock.calls.map(([email]) => email.to)).toEqual([jane.email]);
  });

  it("stays quiet when you have the latest", async () => {
    findLatestVersion.mockResolvedValue(APP_VERSION);
    await server.services.updates.run();

    expect(send).not.toHaveBeenCalled();
    expect(await status()).toMatchObject({ current: APP_VERSION, newer: null });
  });

  it("looks when an admin asks, and says so when that fails", async () => {
    expect((await status()).checkedAt).toBeNull();
    const checked = await admin.send("POST", "/api/updates/check");
    expect(checked.json()).toMatchObject({ newer: "99.0.0" });

    findLatestVersion.mockRejectedValue(new Error("offline"));
    expect((await admin.send("POST", "/api/updates/check")).statusCode).toBe(503);
    // What it knew before still counts.
    expect((await status()).newer).toBe("99.0.0");
  });

  it("is only for admins", async () => {
    const response = await server.app.inject({ method: "GET", url: "/api/updates" });
    expect(response.statusCode).toBe(401);
  });
});

describe("isNewer", () => {
  it("compares numbers instead of text", () => {
    expect(isNewer("0.15.0", "0.14.0")).toBe(true);
    expect(isNewer("0.10.0", "0.9.9")).toBe(true);
    expect(isNewer("1.0.0", "0.99.0")).toBe(true);
    expect(isNewer("0.14.0", "0.14.0")).toBe(false);
    expect(isNewer("0.9.9", "0.14.0")).toBe(false);
  });
});

describe("createFindLatestVersion", () => {
  function github(tag: string, imageStatus: number) {
    return createFindLatestVersion((input) => {
      const url = input as string;
      if (url.includes("/manifests/")) {
        return Promise.resolve(new Response(null, { status: imageStatus }));
      }
      return Promise.resolve(Response.json({ tag_name: tag, token: "pass" }));
    });
  }

  it("waits until the image is there too", async () => {
    expect(await github("v0.15.0", 200)()).toBe("0.15.0");
    expect(await github("v0.15.0", 404)()).toBeUndefined();
  });

  it("refuses anything that isn't a version", async () => {
    await expect(github("v1.0.0<script>", 200)()).rejects.toThrow();
  });
});
