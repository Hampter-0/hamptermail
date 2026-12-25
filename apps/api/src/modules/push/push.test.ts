import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import type { MessagePage } from "@hamptermail/shared";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createClient } from "../../testing/admin-client.js";
import { createFakeStore, mailDomainInput, summary } from "../../testing/fake-mail-store.js";
import { createTestServer, testEnv } from "../../testing/test-server.js";
import { createAdmin, jane } from "../../testing/users-fixture.js";
import type { OpenInboxFn } from "../events/open-inbox.js";
import { readFirebaseConfig } from "./firebase-config.js";
import type { SendPush } from "./push-sender.js";

const token = "a-token-of-a-phone-from-google";

function appFile(packageName = "nl.hampternom.hamptermail") {
  return {
    project_info: { project_number: "123", project_id: "my-mail" },
    client: [
      {
        client_info: {
          mobilesdk_app_id: "1:123:android:abc",
          android_client_info: { package_name: packageName },
        },
        api_key: [{ current_key: "app-key" }],
      },
    ],
  };
}

const keyFile = {
  type: "service_account",
  project_id: "my-mail",
  client_email: "push@my-mail.example",
  private_key: "-----BEGIN PRIVATE KEY-----\nvery-secret\n-----END PRIVATE KEY-----\n",
};

let folder: string;

beforeEach(async () => {
  folder = await mkdtemp(path.join(tmpdir(), "hamptermail-firebase-"));
});

afterEach(async () => {
  await rm(folder, { recursive: true, force: true });
});

async function writeFiles(app: unknown = appFile(), key: unknown = keyFile) {
  await writeFile(path.join(folder, "google-services.json"), JSON.stringify(app));
  await writeFile(path.join(folder, "service-account.json"), JSON.stringify(key));
}

describe("the files of Firebase", () => {
  it("explains what is wrong without showing the key", async () => {
    await expect(readFirebaseConfig(folder)).rejects.toThrow("Could not read google-services.json");
    await writeFiles(appFile("com.example.other"));
    await expect(readFirebaseConfig(folder)).rejects.toThrow("no Android app named");
    await writeFiles(appFile(), { ...keyFile, project_id: "other" });
    await expect(readFirebaseConfig(folder)).rejects.toThrow("different projects");
    await writeFiles(appFile(), { ...keyFile, type: "x" });
    await expect(readFirebaseConfig(folder)).rejects.toThrow(/^((?!very-secret).)*$/);
  });
});

describe("telling phones about new mail", () => {
  const sendPush = vi.fn<SendPush>();
  const openInbox = vi.fn<OpenInboxFn>();
  const store = createFakeStore();
  let server: Awaited<ReturnType<typeof createTestServer>>;
  let admin: Awaited<ReturnType<typeof createClient>>;
  let mailboxId: string;

  function inbox(...uids: number[]): MessagePage {
    const messages = uids.map((uid) => ({ ...summary, uid, conversation: uid }));
    return { messages, total: messages.length, hasMore: false };
  }

  beforeEach(async () => {
    vi.clearAllMocks();
    sendPush.mockResolvedValue("sent");
    openInbox.mockResolvedValue({ close: vi.fn() });
    store.listMessages.mockResolvedValue(inbox(7));
    await writeFiles();
    const env = { ...testEnv, FIREBASE_DIR: folder };
    server = await createTestServer({}, env, {
      checkLogin: () => Promise.resolve(undefined),
      mailStore: store,
      openInbox,
      createPushSender: () => sendPush,
    });
    await createAdmin(server);
    admin = await createClient(server.app, jane.email, jane.password);
    await admin.send("POST", "/api/domains", mailDomainInput);
    await admin.send("POST", "/api/mailboxes", {
      address: "support@example.com",
      displayName: "Support",
      password: "mailbox-password",
    });
    const [mailbox] = await admin.get<{ id: string }[]>("/api/mailboxes");
    mailboxId = mailbox?.id ?? "";
    await server.services.push.start();
  });

  afterEach(async () => {
    await server.app.close();
  });

  async function signUp(muted: string[] = []) {
    const response = await admin.send("PUT", "/api/push/device", { token, muted });
    expect(response.statusCode).toBe(204);
  }

  async function receive(page: MessagePage) {
    const calls = store.listMessages.mock.calls.length;
    store.listMessages.mockResolvedValue(page);
    openInbox.mock.calls.at(-1)?.[1].onChange();
    await vi.waitFor(() => {
      expect(store.listMessages.mock.calls.length).toBeGreaterThan(calls);
    });
    await new Promise((resolve) => setTimeout(resolve, 50));
  }

  async function watching() {
    await vi.waitFor(() => {
      expect(store.listMessages).toHaveBeenCalled();
    });
  }

  it("gives the app what it needs, but never the key", async () => {
    const response = await admin.send("GET", "/api/push");
    expect(response.json()).toEqual({
      app: { projectId: "my-mail", appId: "1:123:android:abc", apiKey: "app-key", senderId: "123" },
    });
    expect((await server.app.inject("/api/push")).statusCode).toBe(401);
  });

  it("pushes for new mail, and for nothing else", async () => {
    await signUp();
    await watching();
    await receive(inbox(8, 7));
    expect(sendPush.mock.calls).toEqual([[token, mailboxId]]);

    // Someone reads it, and an old one is moved back.
    await receive({
      ...inbox(8, 7),
      messages: [{ ...summary, uid: 8, conversation: 8, seen: true }],
    });
    const old = { ...summary, uid: 9, conversation: 9, date: "2026-01-01T10:00:00.000Z" };
    await receive({ ...inbox(8, 7), messages: [old] });
    expect(sendPush).toHaveBeenCalledTimes(1);
  });

  it("forgets a phone without the app", async () => {
    await signUp();
    await watching();
    sendPush.mockResolvedValue("gone");
    await receive(inbox(8, 7));
    await receive(inbox(10, 8, 7));
    expect(sendPush).toHaveBeenCalledTimes(1);
  });

  it("leaves out what you muted, or may not see anymore", async () => {
    await signUp([mailboxId]);
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(openInbox).not.toHaveBeenCalled();

    await signUp();
    await watching();
    await admin.send("PUT", `/api/mailboxes/${mailboxId}/access`, { access: [] });
    await receive(inbox(8, 7));
    expect(sendPush).not.toHaveBeenCalled();
  });
});
