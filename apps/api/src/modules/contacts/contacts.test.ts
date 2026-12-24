import type { Contact, Mailbox, Suggestion } from "@hamptermail/shared";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createFakeStore, createMailServer } from "../../testing/fake-mail-store.js";
import type { SendRaw } from "../compose/smtp-sender.js";

let setup: Awaited<ReturnType<typeof createMailServer>>;
let sendRaw: ReturnType<typeof vi.fn<SendRaw>>;

const ada = { name: "Ada Vos", address: "ada@example.org" };

beforeEach(async () => {
  sendRaw = vi.fn<SendRaw>().mockResolvedValue([]);
  setup = await createMailServer({ mailStore: createFakeStore(), sendRaw });
});

afterEach(async () => {
  await setup.server.app.close();
});

function add(contact: { name: string; address: string }, mailboxId: string | null = null) {
  return setup.admin.send("POST", "/api/contacts", { ...contact, mailboxId });
}

function suggest(search: string) {
  const query = encodeURIComponent(search);
  return setup.admin.get<Suggestion[]>(`${setup.url}/suggestions?search=${query}`);
}

function sendTo(...to: { name: string; address: string }[]) {
  return setup.admin.send("POST", `${setup.url}/send`, { to, subject: "Hi", html: "<p>Hi</p>" });
}

async function setCanSend(canSend: boolean) {
  const { admin, mailboxId } = setup;
  const [mailbox] = await admin.get<Mailbox[]>("/api/mailboxes");
  const access = mailbox?.access.map((rights) => ({ ...rights, canSend }));
  await admin.send("PUT", `/api/mailboxes/${mailboxId}/access`, { access });
}

describe("contacts", () => {
  it("adds, changes and removes them", async () => {
    const { admin, mailboxId } = setup;
    expect((await add({ ...ada, address: "Ada@Example.org" })).statusCode).toBe(204);
    expect((await add(ada)).statusCode).toBe(409);
    // Another address book, so that's fine.
    expect((await add(ada, mailboxId)).statusCode).toBe(204);
    await add({ name: "Bob", address: "bob@example.org" });

    const contacts = await admin.get<Contact[]>("/api/contacts");
    expect(contacts).toHaveLength(3);
    const bob = `/api/contacts/${contacts.find(({ name }) => name === "Bob")?.id ?? ""}`;
    expect((await admin.send("PUT", bob, ada)).statusCode).toBe(409);
    const renamed = { name: "Bobby", address: "bob@example.org" };
    expect((await admin.send("PUT", bob, renamed)).statusCode).toBe(204);
    expect((await admin.send("DELETE", bob)).statusCode).toBe(204);
    expect((await admin.send("DELETE", bob)).statusCode).toBe(404);
  });

  it("imports many at once and leaves out who is already there", async () => {
    const { admin, mailboxId } = setup;
    await add(ada);
    const contacts = Array.from({ length: 5000 }, (_, index) => ({
      name: `Person ${String(index)}`,
      address: `Person${String(index)}@example.org`,
    }));
    const body = { mailboxId: null, contacts: [...contacts.slice(1), { ...ada, name: "Other" }] };
    const first = await admin.send("POST", "/api/contacts/import", body);
    expect(first.json()).toEqual({ added: 4999 });
    const second = await admin.send("POST", "/api/contacts/import", body);
    expect(second.json()).toEqual({ added: 0 });
    const saved = await admin.get<Contact[]>("/api/contacts");
    expect(saved.find(({ address }) => address === ada.address)?.name).toBe(ada.name);

    await setCanSend(false);
    const shared = await admin.send("POST", "/api/contacts/import", { mailboxId, contacts: [ada] });
    expect(shared.statusCode).toBe(403);
    const none = { mailboxId: null, contacts: [] };
    expect((await admin.send("POST", "/api/contacts/import", none)).statusCode).toBe(400);
  });

  it("needs the right to send for the shared ones", async () => {
    const { admin, mailboxId, url } = setup;
    await add(ada, mailboxId);
    await setCanSend(false);

    const [shared] = await admin.get<Contact[]>("/api/contacts");
    expect(shared?.canEdit).toBe(false);
    expect((await admin.send("DELETE", `/api/contacts/${shared?.id ?? ""}`)).statusCode).toBe(403);
    expect((await add(ada, mailboxId)).statusCode).toBe(403);
    expect((await admin.send("GET", `${url}/suggestions?search=a`)).statusCode).toBe(404);
    expect((await admin.send("DELETE", `${url}/suggestions/a@b.c`)).statusCode).toBe(403);
  });
});

describe("suggestions", () => {
  it("remembers who you wrote to, the most used first", async () => {
    await sendTo(ada, { name: "", address: "adam@example.org" });
    await sendTo(
      { name: "", address: "ADAM@example.org" },
      { name: "Adam", address: "adam@example.org" },
    );

    expect(await suggest("ada")).toEqual([
      { name: "Adam", address: "adam@example.org", remembered: true },
      { ...ada, remembered: true },
    ]);
    // Keeps the name when you leave it out later.
    await sendTo({ name: "", address: ada.address });
    expect(await suggest("vos")).toEqual([{ ...ada, remembered: true }]);
  });

  it("prefers contacts, and can forget the rest", async () => {
    await sendTo({ name: "ada", address: ada.address }, { name: "", address: "typo@exmaple.org" });
    await add(ada);
    expect(await suggest("ADA@")).toEqual([{ ...ada, remembered: false }]);

    await setup.admin.send("DELETE", `${setup.url}/suggestions/typo%40exmaple.org`);
    expect(await suggest("typo")).toEqual([]);
  });

  it("doesn't remember what the mail server refused", async () => {
    sendRaw.mockResolvedValue(["wrong@example.org"]);
    await sendTo(ada, { name: "", address: "wrong@example.org" });
    expect(await suggest("example.org")).toEqual([{ ...ada, remembered: true }]);
  });

  it("takes % and _ literally", async () => {
    await sendTo(ada);
    expect(await suggest("%")).toEqual([]);
    expect(await suggest("a_a")).toEqual([]);
  });
});
