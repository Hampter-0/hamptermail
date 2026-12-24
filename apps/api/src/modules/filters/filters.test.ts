import type { Mailbox, MailFilters, SaveMailFiltersInput } from "@hamptermail/shared";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createMailServer } from "../../testing/fake-mail-store.js";
import { createFakeScriptStore } from "../../testing/fake-script-store.js";
import { MailboxUnavailableError } from "../mail/mailbox-unavailable-error.js";

const filter = {
  id: "00000000-0000-4000-8000-000000000001",
  name: "Invoices",
  enabled: true,
  match: "every" as const,
  conditions: [],
  actions: [{ type: "forward" as const, address: "books@example.org" }],
  stop: false,
};

let fake: ReturnType<typeof createFakeScriptStore>;
let setup: Awaited<ReturnType<typeof createMailServer>>;

beforeEach(async () => {
  fake = createFakeScriptStore();
  setup = await createMailServer({ scriptStore: fake.store });
});

afterEach(async () => {
  await setup.server.app.close();
});

function read() {
  return setup.admin.get<MailFilters>(`${setup.url}/filters`);
}

async function save(changes: Partial<SaveMailFiltersInput> = {}) {
  const { filters, autoReply, version } = await read();
  const input = { filters, autoReply, version, keepOtherScript: true, ...changes };
  return setup.admin.send("PUT", `${setup.url}/filters`, input);
}

describe("filters", () => {
  it("starts empty, and only looking changes nothing", async () => {
    expect(await read()).toMatchObject({ filters: [], otherScript: null, running: true });
    expect(fake.scripts.size).toBe(0);
  });

  it("saves them and turns them on", async () => {
    const response = await save({ filters: [filter] });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({ filters: [filter], running: true });
    expect(fake.state.active).toBe("hamptermail");
    expect(fake.scripts.get("hamptermail")).toContain('redirect :copy "books@example.org";');
  });

  it("doesn't overwrite what someone else just saved", async () => {
    const { version } = await read();
    await save({ filters: [filter] });
    const late = await save({ filters: [], version });
    expect(late.statusCode).toBe(409);
    expect(late.json()).toMatchObject({ code: "CHANGED" });
    expect((await read()).filters).toHaveLength(1);
  });

  it("refuses a filter without conditions", async () => {
    const response = await save({ filters: [{ ...filter, match: "all" }] });
    expect(response.statusCode).toBe(400);
  });

  it("needs the right to change settings", async () => {
    const { admin, mailboxId, url } = setup;
    const [mailbox] = await admin.get<Mailbox[]>("/api/mailboxes");
    const access = mailbox?.access.map((row) => ({ ...row, canManageSettings: false }));
    await admin.send("PUT", `/api/mailboxes/${mailboxId}/access`, { access });
    expect((await admin.send("GET", `${url}/filters`)).statusCode).toBe(403);

    await admin.send("PUT", `/api/mailboxes/${mailboxId}/access`, { access: [] });
    expect((await admin.send("GET", `${url}/filters`)).statusCode).toBe(404);
  });

  it("tells when the filter server can't be reached", async () => {
    fake.store.use = () => Promise.reject(new MailboxUnavailableError("UNREACHABLE"));
    const response = await setup.admin.send("GET", `${setup.url}/filters`);
    expect(response.statusCode).toBe(422);
    expect(response.json()).toMatchObject({ code: "UNREACHABLE" });
  });
});

describe("filters of another app", () => {
  beforeEach(() => {
    fake.scripts.set("roundcube", 'require "fileinto"; fileinto "Old";');
    fake.state.active = "roundcube";
  });

  it("keep running until you turn them off", async () => {
    await save({ filters: [filter] });
    expect((await read()).otherScript).toEqual({ name: "roundcube", enabled: true });
    expect(fake.scripts.get("hamptermail")).toContain('include :personal :optional "roundcube"');

    await save({ keepOtherScript: false });
    expect((await read()).otherScript).toEqual({ name: "roundcube", enabled: false });
    expect(fake.scripts.get("hamptermail")).not.toContain("include :personal");
    expect(fake.scripts.has("roundcube")).toBe(true);
  });

  it("can't send a second out of office reply", async () => {
    fake.scripts.set("roundcube", 'require "vacation"; vacation "Away";');
    const { autoReply } = await read();
    const on = { ...autoReply, enabled: true, message: "Away" };
    const refused = await save({ autoReply: on });
    expect(refused.json()).toMatchObject({ code: "TWO_AUTO_REPLIES" });
    expect((await save({ autoReply: on, keepOtherScript: false })).statusCode).toBe(200);
  });

  it("tells when the other app took over again", async () => {
    await save({ filters: [filter] });
    fake.state.active = "roundcube";
    expect(await read()).toMatchObject({ running: false, filters: [filter] });
  });

  it("aren't lost when they were written over ours", async () => {
    fake.scripts.set("hamptermail", "# rule:[Invoices]\r\nkeep;\r\n");
    fake.state.active = "hamptermail";
    await save({ filters: [filter] });
    expect(fake.scripts.get("hamptermail-other-1")).toContain("rule:[Invoices]");
    expect((await read()).otherScript).toEqual({ name: "hamptermail-other-1", enabled: true });
  });

  it("stay the ones that run when ours was rewritten but is off", async () => {
    fake.scripts.set("hamptermail", "# rule:[Invoices]\r\nkeep;\r\n");
    await save({ filters: [filter] });
    expect((await read()).otherScript).toEqual({ name: "roundcube", enabled: true });
    expect(fake.scripts.get("hamptermail-other-1")).toContain("rule:[Invoices]");
  });

  it("keep running when they were a loose file on the server", async () => {
    fake.scripts.clear();
    Object.assign(fake.state, { active: "", looseFile: 'fileinto "Old";' });
    await save({ filters: [filter] });
    expect(fake.scripts.get("hamptermail")).toContain('include :personal :optional "dovecot.orig"');
    expect((await read()).otherScript).toEqual({ name: "dovecot.orig", enabled: true });
  });
});
