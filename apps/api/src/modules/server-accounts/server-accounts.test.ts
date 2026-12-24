import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import type { Mailbox, MailLoginFailure } from "@hamptermail/shared";
import bcrypt from "bcryptjs";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createClient, type Client } from "../../testing/admin-client.js";
import { createTestServer, testEnv } from "../../testing/test-server.js";
import { createAdmin, jane } from "../../testing/users-fixture.js";

const domain = {
  name: "example.com",
  host: "mail.example.com",
  imapPort: 993,
  smtpPort: 587,
  sievePort: 4190,
  verifyCertificate: true,
};
const info = { address: "info@example.com", displayName: "Info", password: "a-long-password" };
const existing = "# keep me\nsales@example.com|{SHA512-CRYPT}$6$salt$hash|userdb_mail=x\n";

let folder: string;
let server: Awaited<ReturnType<typeof createTestServer>>;
let admin: Client;
let failures: MailLoginFailure[];

const accountsFile = () => path.join(folder, "postfix-accounts.cf");
const readAccounts = () => readFile(accountsFile(), "utf8");

beforeEach(async () => {
  failures = [];
  folder = await mkdtemp(path.join(tmpdir(), "hamptermail-accounts-"));
  await writeFile(accountsFile(), existing);
  server = await createTestServer(
    {},
    { ...testEnv, MAILSERVER_CONFIG_DIR: folder },
    { checkLogin: () => Promise.resolve(failures.shift()), accountWaits: [0, 0] },
  );
  await createAdmin(server);
  admin = await createClient(server.app, jane.email, jane.password);
  await admin.send("POST", "/api/domains", domain);
});

afterEach(async () => {
  await server.app.close();
  await rm(folder, { recursive: true });
});

async function createInfo() {
  const response = await admin.send("POST", "/api/server-accounts", info);
  expect(response.statusCode).toBe(204);
  const linked = await admin.get<Mailbox[]>("/api/mailboxes");
  return linked.find(({ address }) => address === info.address)?.id ?? "";
}

async function create(input: object) {
  const response = await admin.send("POST", "/api/server-accounts", { ...info, ...input });
  if (response.statusCode === 204) {
    return undefined;
  }
  return response.json<{ code: string }>().code;
}

describe("accounts on the mail server", () => {
  it("creates one, and links it once the mail server knows it", async () => {
    failures = ["WRONG_PASSWORD"];
    const id = await createInfo();

    expect(id).not.toBe("");
    const text = await readAccounts();
    expect(text.startsWith(existing)).toBe(true);
    expect(text).not.toContain(info.password);
    const hash = /^info@example\.com\|\{BLF-CRYPT\}(.+)$/m.exec(text)?.[1] ?? "";
    expect(await bcrypt.compare(info.password, hash)).toBe(true);
    expect(await admin.get("/api/server-accounts")).toEqual({
      status: "ready",
      addresses: ["sales@example.com", info.address],
    });
  });

  it("says why one can't be created, without touching the file", async () => {
    await writeFile(
      path.join(folder, "postfix-virtual.cf"),
      "help@example.com sales@example.com\n",
    );

    expect(await create({ address: "info@other.com" })).toBe("UNKNOWN_DOMAIN");
    expect(await create({ address: "sales@example.com" })).toBe("ACCOUNT_EXISTS");
    expect(await create({ address: "help@example.com" })).toBe("IS_ALIAS");
    expect(
      (await admin.send("POST", "/api/server-accounts", { ...info, password: "short" })).statusCode,
    ).toBe(400);
    expect(await readAccounts()).toBe(existing);
  });

  it("tells it apart when only linking failed", async () => {
    failures = ["UNREACHABLE"];
    expect(await create({})).toBe("CREATED_NOT_LINKED");
    expect(await readAccounts()).toContain(info.address);
  });

  it("changes a password and keeps the other settings", async () => {
    await admin.send("POST", "/api/mailboxes", { ...info, address: "sales@example.com" });
    const [sales] = await admin.get<Mailbox[]>("/api/mailboxes");
    const url = `/api/mailboxes/${sales?.id ?? ""}/server-password`;

    const changed = await admin.send("PUT", url, { password: "another-password" });

    expect(changed.statusCode).toBe(204);
    expect(await readAccounts()).toMatch(
      /^# keep me\nsales@example\.com\|\{BLF-CRYPT\}[^|]+\|userdb_mail=x\n$/,
    );
  });

  it("removes one, but not the last or one with aliases", async () => {
    const url = `/api/mailboxes/${await createInfo()}/server-account`;
    const aliases = path.join(folder, "postfix-virtual.cf");
    await writeFile(aliases, "help@example.com sales@example.com,info@example.com\n");
    expect((await admin.send("DELETE", url)).json()).toMatchObject({ code: "HAS_ALIASES" });

    await rm(aliases);
    const withInfo = await readAccounts();
    await writeFile(accountsFile(), withInfo.replace(/^sales.*\n/m, ""));
    expect((await admin.send("DELETE", url)).json()).toMatchObject({ code: "LAST_ACCOUNT" });

    await writeFile(accountsFile(), withInfo);
    expect((await admin.send("DELETE", url)).statusCode).toBe(204);
    expect(await readAccounts()).toBe(existing);
    expect(await admin.get("/api/mailboxes")).toEqual([]);
  });

  it("keeps both when two are created at once", async () => {
    await Promise.all([create({}), create({ address: "team@example.com" })]);
    const { addresses } = await admin.get<{ addresses: string[] }>("/api/server-accounts");
    expect(addresses.sort()).toEqual([info.address, "sales@example.com", "team@example.com"]);
  });

  it("is only for admins", async () => {
    const response = await server.app.inject({ method: "GET", url: "/api/server-accounts" });
    expect(response.statusCode).toBe(401);
  });
});

it("stays off without the settings folder", async () => {
  const plain = await createTestServer();
  await createAdmin(plain);
  const client = await createClient(plain.app, jane.email, jane.password);
  expect(await client.get("/api/server-accounts")).toEqual({ status: "off", addresses: [] });
  expect((await client.send("POST", "/api/server-accounts", info)).json()).toMatchObject({
    code: "NOT_READY",
  });
  await plain.app.close();
});
