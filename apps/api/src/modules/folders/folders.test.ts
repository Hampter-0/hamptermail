import type { Mailbox, MailboxRights } from "@hamptermail/shared";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createFakeStore, createMailServer } from "../../testing/fake-mail-store.js";
import { createFakeScriptStore } from "../../testing/fake-script-store.js";
import { noSettings, writeScript } from "../filters/filter-script.js";
import { FolderError } from "./folder-error.js";

let store: ReturnType<typeof createFakeStore>;
let scripts: ReturnType<typeof createFakeScriptStore>;
let setup: Awaited<ReturnType<typeof createMailServer>>;

beforeEach(async () => {
  store = createFakeStore();
  scripts = createFakeScriptStore();
  setup = await createMailServer({ mailStore: store, scriptStore: scripts.store });
});

afterEach(async () => {
  await setup.server.app.close();
});

const input = { name: "Customers", parent: null };

async function setRights(rights: Partial<MailboxRights>) {
  const { admin, mailboxId } = setup;
  const [mailbox] = await admin.get<Mailbox[]>("/api/mailboxes");
  const access = mailbox?.access.map((row) => ({ ...row, ...rights }));
  await admin.send("PUT", `/api/mailboxes/${mailboxId}/access`, { access });
}

function filterTo(folder: string) {
  return {
    id: "00000000-0000-4000-8000-000000000001",
    name: folder,
    enabled: true,
    match: "every" as const,
    conditions: [],
    actions: [{ type: "move" as const, folder }],
    stop: true,
  };
}

describe("folders", () => {
  it("makes, changes, removes and empties them", async () => {
    const { admin, url } = setup;
    const created = await admin.send("POST", `${url}/folders`, { ...input, name: " Clients " });
    expect(created.statusCode).toBe(201);
    expect(store.createFolder.mock.lastCall?.[1]).toEqual({ name: "Clients", parent: null });

    const changed = await admin.send("PUT", `${url}/folders?folder=Clients`, input);
    expect(changed.json()).toEqual({ path: "Customers" });
    expect(store.changeFolder.mock.lastCall?.slice(1)).toEqual(["Clients", input]);

    const removed = await admin.send("DELETE", `${url}/folders?folder=Customers`);
    expect(removed.statusCode).toBe(204);
    expect(store.removeFolder.mock.lastCall?.[1]).toBe("Customers");

    const emptied = await admin.send("POST", `${url}/folders/empty?folder=Trash`);
    expect(emptied.statusCode).toBe(204);
    expect(store.emptyFolder.mock.lastCall?.[1]).toBe("Trash");
  });

  it("always wants to know which folder", async () => {
    const { admin, url } = setup;
    expect((await admin.send("DELETE", `${url}/folders`)).statusCode).toBe(400);
    expect((await admin.send("POST", `${url}/folders/empty`)).statusCode).toBe(400);
    expect(store.removeFolder).not.toHaveBeenCalled();
    expect(store.emptyFolder).not.toHaveBeenCalled();
  });

  it("needs the right to manage folders", async () => {
    const { admin, url } = setup;
    await setRights({ canManageFolders: false });
    expect((await admin.send("POST", `${url}/folders`, input)).statusCode).toBe(403);
    expect((await admin.send("PUT", `${url}/folders?folder=A`, input)).statusCode).toBe(403);
    expect((await admin.send("DELETE", `${url}/folders?folder=A`)).statusCode).toBe(403);
  });

  it("needs the right to delete for anything that takes mail away", async () => {
    const { admin, url } = setup;
    await setRights({ canDelete: false });
    expect((await admin.send("DELETE", `${url}/folders?folder=A`)).statusCode).toBe(403);
    expect((await admin.send("POST", `${url}/folders/empty?folder=Trash`)).statusCode).toBe(403);
    expect((await admin.send("POST", `${url}/folders`, input)).statusCode).toBe(201);
  });

  it("says why something can't be done", async () => {
    const { admin, url } = setup;
    store.createFolder.mockRejectedValue(new FolderError("ALREADY_EXISTS"));
    const response = await admin.send("POST", `${url}/folders`, input);
    expect(response.statusCode).toBe(409);
    expect(response.json()).toMatchObject({ code: "ALREADY_EXISTS" });

    store.removeFolder.mockResolvedValue(undefined);
    expect((await admin.send("DELETE", `${url}/folders?folder=A`)).statusCode).toBe(404);
  });

  it("takes the filters along to the new name", async () => {
    const names = ["Clients", "Clients.Acme", "Clients2"];
    scripts.scripts.set(
      "hamptermail",
      writeScript({ ...noSettings, filters: names.map(filterTo) }),
    );
    await setup.admin.send("PUT", `${setup.url}/folders?folder=Clients`, input);
    await vi.waitFor(() => {
      const script = scripts.scripts.get("hamptermail");
      expect(script).toContain('fileinto "Customers";');
      expect(script).toContain('fileinto "Customers.Acme";');
      expect(script).toContain('fileinto "Clients2";');
    });
  });

  it("still changes the name when the filters can't be reached", async () => {
    scripts.store.use = () => Promise.reject(new Error("No filters here"));
    const response = await setup.admin.send("PUT", `${setup.url}/folders?folder=Clients`, input);
    expect(response.statusCode).toBe(200);
  });
});
