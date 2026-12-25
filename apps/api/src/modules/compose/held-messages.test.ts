import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createFakeStore, createMailServer } from "../../testing/fake-mail-store.js";
import type { SendRaw } from "./smtp-sender.js";

let setup: Awaited<ReturnType<typeof createMailServer>>;
let store: ReturnType<typeof createFakeStore>;
let sendRaw: ReturnType<typeof vi.fn<SendRaw>>;

const message = {
  to: [{ name: "Ada", address: "ada@example.org" }],
  subject: "Hello",
  html: "<p>Hi</p>",
};

beforeEach(async () => {
  store = createFakeStore();
  sendRaw = vi.fn<SendRaw>().mockResolvedValue([]);
  setup = await createMailServer({ mailStore: store, sendRaw });
});

afterEach(async () => {
  await setup.server.app.close();
});

describe("holding a message", () => {
  it("waits before sending, so you can take it back", async () => {
    const { admin, url } = setup;
    const held = { ...message, draftUid: 5, id: "first", seconds: 30 };
    expect((await admin.send("POST", `${url}/held`, held)).statusCode).toBe(202);
    const result = admin.send("GET", `${url}/held/first/result`);
    expect((await admin.send("DELETE", `${url}/held/first`)).statusCode).toBe(204);

    expect((await result).json()).toMatchObject({ code: "TAKEN_BACK" });
    expect(sendRaw).not.toHaveBeenCalled();
    expect(store.removeDraft).not.toHaveBeenCalled();
    expect((await admin.send("DELETE", `${url}/held/first`)).statusCode).toBe(404);
    expect((await admin.send("GET", `${url}/held/other/result`)).statusCode).toBe(404);
  });

  it("sends once when the time is up, and tells how it went", async () => {
    const { admin, url } = setup;
    const held = { ...message, id: "short", seconds: 1 };
    await admin.send("POST", `${url}/held`, held);
    // Again, like after a bad connection.
    await admin.send("POST", `${url}/held`, held);

    const sent = { rejected: [], savedToSent: true };
    expect(await admin.get(`${url}/held/short/result`)).toEqual(sent);
    expect(await admin.get(`${url}/held/short/result`)).toEqual(sent);
    expect((await admin.send("DELETE", `${url}/held/short`)).statusCode).toBe(404);
    expect(sendRaw).toHaveBeenCalledTimes(1);
  });

  it("sends what is waiting before the server stops", async () => {
    const { admin, url } = setup;
    await admin.send("POST", `${url}/held`, { ...message, id: "long", seconds: 30 });
    await setup.server.app.close();
    expect(sendRaw).toHaveBeenCalledTimes(1);
    expect(store.saveMessage).toHaveBeenCalledTimes(1);
  });

  it("refuses a message without recipients right away", async () => {
    const { admin, url } = setup;
    const held = { ...message, to: [], id: "nobody", seconds: 5 };
    expect((await admin.send("POST", `${url}/held`, held)).statusCode).toBe(400);
  });
});
