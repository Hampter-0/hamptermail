import type { Mailbox } from "@hamptermail/shared";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createFakeStore,
  createMailServer,
  noThread,
  summary,
} from "../../testing/fake-mail-store.js";
import type { SendRaw } from "../compose/smtp-sender.js";
import type { StoredMessage } from "../mail/read-message.js";
import { postOneClick, type PostOneClick } from "./post-one-click.js";
import { isPublicAddress, publicLookup } from "./public-address.js";
import { mailToSend, unsubscribeOption } from "./unsubscribe-options.js";

const PAGE = "https://news.example/stop?u=1";

function headers(list: string, post = "") {
  return `List-Unsubscribe: ${list}\r\n${post}`;
}

describe("ways to unsubscribe", () => {
  it("prefers the one without extra steps", () => {
    const both = `<mailto:stop@news.example?subject=Stop%20me>,\r\n\t<${PAGE}>`;
    const post = "List-Unsubscribe-Post: List-Unsubscribe=One-Click\r\n";
    expect(unsubscribeOption(headers(both, post))).toEqual({ kind: "click", url: PAGE });
    expect(unsubscribeOption(headers(both))).toEqual({ kind: "mail" });
    expect(unsubscribeOption(headers(`<${PAGE}>`))).toEqual({ kind: "link", url: PAGE });
    expect(mailToSend(headers(both))).toEqual({
      address: "stop@news.example",
      subject: "Stop me",
      body: "",
    });
  });

  it("ignores anything odd", () => {
    expect(unsubscribeOption("Subject: Hi")).toBeNull();
    expect(
      unsubscribeOption(headers("<http://news.example/stop>, <javascript:alert(1)>")),
    ).toBeNull();
    expect(unsubscribeOption(headers("<mailto:a@b.example,c@d.example>"))).toBeNull();
    expect(unsubscribeOption(headers("<mailto:%zz@b.example>, <https://>"))).toBeNull();
  });
});

describe("visiting the address of a stranger", () => {
  it("never reaches our own network", async () => {
    for (const address of [
      "127.0.0.1",
      "10.1.2.3",
      "172.18.0.2",
      "192.168.1.1",
      "169.254.169.254",
    ]) {
      expect(isPublicAddress(address)).toBe(false);
    }
    for (const address of ["::1", "::ffff:127.0.0.1", "fd00::1", "fe80::1", "2002:7f00:1::"]) {
      expect(isPublicAddress(address)).toBe(false);
    }
    expect(isPublicAddress("93.184.215.14")).toBe(true);
    expect(isPublicAddress("2606:4700::1111")).toBe(true);

    const error = await new Promise((resolve) => {
      publicLookup("localhost", {}, resolve);
    });
    expect(error).toBeInstanceOf(Error);
    for (const url of [
      "https://127.0.0.1/",
      "https://[::1]/",
      "https://localhost/",
      "https://news.example:8443/",
      "http://news.example/",
    ]) {
      expect(await postOneClick(url)).toBe(false);
    }
  });
});

describe("unsubscribing", () => {
  let setup: Awaited<ReturnType<typeof createMailServer>>;
  const store = createFakeStore();
  const sendRaw = vi.fn<SendRaw>();
  const post = vi.fn<PostOneClick>();

  beforeEach(async () => {
    vi.clearAllMocks();
    sendRaw.mockResolvedValue([]);
    setup = await createMailServer({ mailStore: store, sendRaw, postOneClick: post });
  });

  afterEach(async () => {
    await setup.server.app.close();
  });

  function receive(change: Partial<StoredMessage>) {
    store.readMessage.mockResolvedValue({
      summary,
      cc: [],
      thread: noThread,
      warnings: [],
      unsubscribe: null,
      content: [],
      attachments: [],
      truncated: false,
      ...change,
    });
  }

  function unsubscribe() {
    return setup.admin.send("POST", `${setup.url}/messages/7/unsubscribe?folder=INBOX`);
  }

  it("tells the sender of the newsletter", async () => {
    receive({ unsubscribe: { kind: "click", url: PAGE } });
    post.mockResolvedValueOnce(true);
    expect((await unsubscribe()).statusCode).toBe(204);
    expect(post).toHaveBeenCalledWith(PAGE);

    post.mockResolvedValueOnce(false);
    const refused = await unsubscribe();
    expect(refused.statusCode).toBe(422);
    expect(refused.json()).toMatchObject({ code: "NOT_ACCEPTED" });
  });

  it("sends a mail when that's what they ask for", async () => {
    const mail = { address: "stop@news.example", subject: "Stop <me>", body: "" };
    receive({ unsubscribe: { kind: "mail" }, unsubscribeMail: mail });
    expect((await unsubscribe()).statusCode).toBe(204);
    expect(sendRaw.mock.calls[0]?.[1]).toEqual(["stop@news.example"]);
    expect(sendRaw.mock.calls[0]?.[2].toString()).toContain("Subject: Stop <me>");
  });

  it("does nothing without a way to, or the right to send", async () => {
    receive({});
    expect((await unsubscribe()).statusCode).toBe(404);

    receive({ unsubscribe: { kind: "click", url: PAGE } });
    const [mailbox] = await setup.admin.get<Mailbox[]>("/api/mailboxes");
    const access = mailbox?.access.map((entry) => ({ ...entry, canSend: false }));
    await setup.admin.send("PUT", `/api/mailboxes/${setup.mailboxId}/access`, { access });
    expect((await unsubscribe()).statusCode).toBe(403);
    expect(post).not.toHaveBeenCalled();
  });
});
