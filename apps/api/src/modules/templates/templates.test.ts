import type { Mailbox, MyMailbox, Template } from "@hamptermail/shared";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createClient } from "../../testing/admin-client.js";
import { createMailServer } from "../../testing/fake-mail-store.js";

let setup: Awaited<ReturnType<typeof createMailServer>>;

beforeEach(async () => {
  setup = await createMailServer({});
});

afterEach(async () => {
  await setup.server.app.close();
});

const body = { name: "Thanks", html: "<p>Thank you</p>" };

async function setRights(rights: { canManageSettings: boolean } | undefined) {
  const { admin, mailboxId } = setup;
  const [mailbox] = await admin.get<Mailbox[]>("/api/mailboxes");
  const own = mailbox?.access[0];
  const access = [];
  if (own && rights) {
    access.push({ ...own, ...rights });
  }
  await admin.send("PUT", `/api/mailboxes/${mailboxId}/access`, { access });
}

async function createSam() {
  const { admin, server } = setup;
  const sam = { name: "Sam", email: "sam@example.com", role: "user" };
  const password = "another-good-password";
  const invite = await admin.send("POST", "/api/users", sam);
  const token = new URL(invite.json<{ url: string }>().url).searchParams.get("token");
  await server.app.inject({
    method: "POST",
    url: "/api/auth/reset-password",
    payload: { token, newPassword: password },
  });
  return createClient(server.app, sam.email, password);
}

describe("templates", () => {
  it("adds, changes and removes them", async () => {
    const { admin, mailboxId } = setup;
    await admin.send("POST", "/api/templates", { ...body, mailboxId: null });
    await admin.send("POST", "/api/templates", { ...body, name: "Offer", mailboxId });

    const [offer, thanks] = await admin.get<Template[]>("/api/templates");
    expect(offer).toMatchObject({ name: "Offer", mailboxId, canEdit: true });
    expect(thanks).toMatchObject({ ...body, mailboxId: null, canEdit: true });

    const url = `/api/templates/${offer?.id ?? ""}`;
    expect((await admin.send("PUT", url, { ...body, name: "New" })).statusCode).toBe(204);
    await admin.send("DELETE", `/api/templates/${thanks?.id ?? ""}`);
    expect(await admin.get<Template[]>("/api/templates")).toMatchObject([{ name: "New" }]);
  });

  it("only lets people with the right change the shared ones", async () => {
    const { admin, mailboxId } = setup;
    await admin.send("POST", "/api/templates", { ...body, mailboxId });
    await setRights({ canManageSettings: false });

    const [shared] = await admin.get<Template[]>("/api/templates");
    expect(shared?.canEdit).toBe(false);
    const url = `/api/templates/${shared?.id ?? ""}`;
    expect((await admin.send("PUT", url, body)).statusCode).toBe(403);
    expect((await admin.send("DELETE", url)).statusCode).toBe(403);
    const add = await admin.send("POST", "/api/templates", { ...body, mailboxId });
    expect(add.statusCode).toBe(403);

    await setRights(undefined);
    expect(await admin.get("/api/templates")).toEqual([]);
    expect((await admin.send("PUT", url, body)).statusCode).toBe(404);
  });

  it("keeps your own templates to yourself, even from an admin", async () => {
    const { admin } = setup;
    const user = await createSam();
    await user.send("POST", "/api/templates", { ...body, mailboxId: null });
    const [own] = await user.get<Template[]>("/api/templates");

    expect(await admin.get("/api/templates")).toEqual([]);
    const url = `/api/templates/${own?.id ?? ""}`;
    expect((await admin.send("PUT", url, body)).statusCode).toBe(404);
    expect((await admin.send("DELETE", url)).statusCode).toBe(404);
  });
});

describe("signature", () => {
  it("comes along with the mailbox", async () => {
    const { admin, url } = setup;
    const html = "<p>{{user.name}}</p>";
    expect((await admin.send("PUT", `${url}/signature`, { html })).statusCode).toBe(204);
    const [mailbox] = await admin.get<MyMailbox[]>("/api/my-mailboxes");
    expect(mailbox?.signature).toBe(html);
  });

  it("needs the right to change settings", async () => {
    const { admin, url } = setup;
    await setRights({ canManageSettings: false });
    expect((await admin.send("PUT", `${url}/signature`, { html: "x" })).statusCode).toBe(403);
    await setRights(undefined);
    expect((await admin.send("PUT", `${url}/signature`, { html: "x" })).statusCode).toBe(404);
  });
});
