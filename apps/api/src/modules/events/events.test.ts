import type { AddressInfo } from "node:net";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createMailServer } from "../../testing/fake-mail-store.js";
import { signIn, cookieHeader } from "../../testing/users-fixture.js";
import type { OpenInboxFn } from "./open-inbox.js";

let setup: Awaited<ReturnType<typeof createMailServer>>;
let openInbox: ReturnType<typeof vi.fn<OpenInboxFn>>;

beforeEach(async () => {
  openInbox = vi.fn<OpenInboxFn>().mockResolvedValue({ close: vi.fn() });
  setup = await createMailServer({ openInbox });
});

afterEach(async () => {
  await setup.server.app.close();
});

async function connect() {
  const { app } = setup.server;
  const cookie = cookieHeader((await signIn(app)).headers["set-cookie"]);
  await app.listen({ port: 0, host: "127.0.0.1" });
  const { port } = app.server.address() as AddressInfo;
  const response = await fetch(`http://127.0.0.1:${String(port)}/api/events`, {
    headers: { cookie },
  });
  const reader = response.body?.pipeThrough(new TextDecoderStream()).getReader();
  if (!reader) {
    throw new Error("No body");
  }
  return { response, read: async () => (await reader.read()).value };
}

describe("events", () => {
  it("tells which mailbox changed", async () => {
    const { response, read } = await connect();
    expect(response.headers.get("content-type")).toBe("text/event-stream");
    expect(await read()).toContain("retry");

    openInbox.mock.calls[0]?.[1].onChange();
    expect(await read()).toBe(
      `event: mail\ndata: ${JSON.stringify({ mailboxId: setup.mailboxId })}\n\n`,
    );
  });

  it("doesn't keep the server from closing", async () => {
    const { read } = await connect();
    await read();
    await setup.server.app.close();
    expect(await read()).toBeUndefined();
  });

  it("doesn't listen to mailboxes you can't read", async () => {
    const { admin, mailboxId } = setup;
    await admin.send("PUT", `/api/mailboxes/${mailboxId}/access`, { access: [] });
    const { read } = await connect();
    await read();
    expect(openInbox).not.toHaveBeenCalled();
  });

  it("is only for people who are signed in", async () => {
    const response = await setup.server.app.inject({ method: "GET", url: "/api/events" });
    expect(response.statusCode).toBe(401);
  });
});
