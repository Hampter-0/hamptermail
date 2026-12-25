import { generateKeyPairSync } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createPushSender } from "./push-sender.js";

const { privateKey } = generateKeyPairSync("rsa", {
  modulusLength: 2048,
  publicKeyEncoding: { type: "spki", format: "pem" },
  privateKeyEncoding: { type: "pkcs8", format: "pem" },
});
const key = { projectId: "my-mail", email: "push@my-mail.example", privateKey };

let answers: Response[];
const request = vi.fn<typeof fetch>(() => Promise.resolve(answers.shift() ?? new Response("{}")));

beforeEach(() => {
  request.mockClear();
  answers = [Response.json({ access_token: "pass", expires_in: 3600 })];
});

function sentTo(call: number) {
  const [url, init] = request.mock.calls[call] ?? [];
  return { url, init };
}

describe("push messages", () => {
  it("only tells in which mailbox to look", async () => {
    const send = createPushSender(key, request);
    expect(await send("phone", "support")).toBe("sent");

    const { url, init } = sentTo(1);
    expect(url).toBe("https://fcm.googleapis.com/v1/projects/my-mail/messages:send");
    expect(new Headers(init?.headers).get("authorization")).toBe("Bearer pass");
    expect(JSON.parse(init?.body as string)).toEqual({
      message: {
        token: "phone",
        data: { mailboxId: "support" },
        android: { priority: "HIGH", ttl: "86400s", collapse_key: "support" },
      },
    });
  });

  it("asks Google for a pass once", async () => {
    const send = createPushSender(key, request);
    await send("phone", "support");
    await send("phone", "billing");
    const passes = request.mock.calls.filter(
      ([url]) => url === "https://oauth2.googleapis.com/token",
    );
    expect(passes).toHaveLength(1);
  });

  it("notices when the app is gone, and doesn't put answers of Google in an error", async () => {
    const send = createPushSender(key, request);
    answers.push(Response.json({ error: { status: "NOT_FOUND" } }, { status: 404 }));
    expect(await send("phone", "support")).toBe("gone");
    answers.push(new Response("secret details", { status: 500 }));
    await expect(send("phone", "support")).rejects.toThrow(/^((?!secret).)*500$/);
  });
});
