import type { Invite, ManagedUser } from "@hamptermail/shared";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createClient, type Client } from "../../testing/admin-client.js";
import { createTestServer } from "../../testing/test-server.js";
import { createAdmin, jane } from "../../testing/users-fixture.js";

const sam = { name: "Sam Smit", email: "sam@example.com", role: "user" };
const samsPassword = "a-password-for-sam";

let server: Awaited<ReturnType<typeof createTestServer>>;
let admin: Client;

beforeEach(async () => {
  server = await createTestServer();
  await createAdmin(server);
  admin = await createClient(server.app, jane.email, jane.password);
});

afterEach(async () => {
  await server.app.close();
});

async function findUser(email: string) {
  const users = await admin.get<ManagedUser[]>("/api/users");
  const found = users.find((user) => user.email === email);
  if (!found) {
    throw new Error(`No user ${email}`);
  }
  return found;
}

function choosePassword(url: string, newPassword = samsPassword) {
  const token = new URL(url).searchParams.get("token");
  return server.app.inject({
    method: "POST",
    url: "/api/auth/reset-password",
    payload: { token, newPassword },
  });
}

async function inviteSam() {
  return (await admin.send("POST", "/api/users", sam)).json<Invite>();
}

describe("users", () => {
  it("lets an invited user choose a password and sign in", async () => {
    const { url } = await inviteSam();
    expect(server.emails.map((email) => email.subject)).toEqual(["You're invited to Hamptermail"]);
    expect(server.emails[0]?.text).toContain(url);
    expect((await findUser(sam.email)).pending).toBe(true);

    expect((await choosePassword(url)).statusCode).toBe(200);

    expect((await findUser(sam.email)).pending).toBe(false);
    // No "your password was changed" for a first password.
    expect(server.emails).toHaveLength(1);
    const client = await createClient(server.app, sam.email, samsPassword);
    expect(await client.get("/api/my-mailboxes")).toEqual([]);
    expect((await choosePassword(url)).statusCode).toBe(400);
  });

  it("only makes a new invite link while someone is still pending", async () => {
    await inviteSam();
    const { id } = await findUser(sam.email);

    const again = await admin.send("POST", `/api/users/${id}/invite`);
    expect(again.statusCode).toBe(200);
    await choosePassword(again.json<Invite>().url);

    expect((await admin.send("POST", `/api/users/${id}/invite`)).statusCode).toBe(404);
  });

  it("refuses an email that's taken", async () => {
    expect((await admin.send("POST", "/api/users", { ...sam, email: jane.email })).statusCode).toBe(
      409,
    );
  });

  it("changes and removes a user, but never yourself", async () => {
    await inviteSam();
    const { id } = await findUser(sam.email);
    const own = await findUser(jane.email);
    const update = { name: "Sam S.", role: "admin" };

    expect((await admin.send("PUT", `/api/users/${id}`, update)).statusCode).toBe(204);
    expect(await findUser(sam.email)).toMatchObject(update);
    expect((await admin.send("DELETE", `/api/users/${id}`)).statusCode).toBe(204);
    expect((await admin.send("DELETE", `/api/users/${id}`)).statusCode).toBe(404);

    expect((await admin.send("DELETE", `/api/users/${own.id}`)).statusCode).toBe(409);
    const demote = await admin.send("PUT", `/api/users/${own.id}`, { name: "Jane", role: "user" });
    expect(demote.statusCode).toBe(409);
  });

  it("keeps everything for admins away from others", async () => {
    await choosePassword((await inviteSam()).url);
    const client = await createClient(server.app, sam.email, samsPassword);

    for (const url of ["/api/users", "/api/domains", "/api/mailboxes"]) {
      expect((await client.send("GET", url)).statusCode).toBe(403);
      expect((await client.send("POST", url, {})).statusCode).toBe(403);
      expect((await server.app.inject({ method: "GET", url })).statusCode).toBe(401);
    }
  });
});
