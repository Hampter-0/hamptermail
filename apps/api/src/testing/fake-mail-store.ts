import type { Mailbox } from "@hamptermail/shared";
import { vi } from "vitest";
import type { MailStore } from "../modules/mail/mail-store.js";
import type { Connections } from "../services.js";
import { createClient } from "./admin-client.js";
import { createTestServer, testEnv } from "./test-server.js";
import { createAdmin, jane } from "./users-fixture.js";

export const mailDomainInput = {
  name: "example.com",
  host: "mail.example.com",
  imapPort: 993,
  smtpPort: 587,
  sievePort: 4190,
  verifyCertificate: true,
};
export const summary = {
  uid: 7,
  subject: "Hello",
  from: [{ name: "Ada", address: "ada@example.org" }],
  to: [],
  date: "2026-12-01T10:00:00.000Z",
  seen: false,
  flagged: false,
  answered: false,
  hasAttachments: false,
};

export function createFakeStore() {
  return {
    listFolders: vi.fn<MailStore["listFolders"]>().mockResolvedValue([]),
    createFolder: vi.fn<MailStore["createFolder"]>().mockResolvedValue({ path: "Clients" }),
    changeFolder: vi.fn<MailStore["changeFolder"]>().mockResolvedValue({ path: "Customers" }),
    removeFolder: vi.fn<MailStore["removeFolder"]>().mockResolvedValue(true),
    emptyFolder: vi.fn<MailStore["emptyFolder"]>().mockResolvedValue(true),
    listMessages: vi.fn<MailStore["listMessages"]>().mockResolvedValue({
      messages: [{ ...summary, conversation: summary.uid }],
      total: 1,
      hasMore: false,
    }),
    searchEverywhere: vi.fn<MailStore["searchEverywhere"]>().mockResolvedValue({
      messages: [{ ...summary, folder: "Clients" }],
      total: 1,
      hasMore: false,
    }),
    readMessage: vi.fn<MailStore["readMessage"]>().mockResolvedValue(undefined),
    readConversation: vi.fn<MailStore["readConversation"]>().mockResolvedValue(undefined),
    readAttachment: vi.fn<MailStore["readAttachment"]>().mockResolvedValue(undefined),
    changeFlags: vi.fn<MailStore["changeFlags"]>().mockResolvedValue(true),
    moveMessages: vi
      .fn<MailStore["moveMessages"]>()
      .mockResolvedValue({ folder: "Trash", uids: [3] }),
    deleteForever: vi.fn<MailStore["deleteForever"]>().mockResolvedValue(true),
    saveMessage: vi.fn<MailStore["saveMessage"]>().mockResolvedValue(12),
    readDraft: vi.fn<MailStore["readDraft"]>().mockResolvedValue(undefined),
    removeDraft: vi.fn<MailStore["removeDraft"]>().mockResolvedValue(undefined),
    markReplied: vi.fn<MailStore["markReplied"]>().mockResolvedValue(undefined),
    markAnswered: vi.fn<MailStore["markAnswered"]>().mockResolvedValue(undefined),
    close: vi.fn<MailStore["close"]>(),
  };
}

export const noThread = {
  replyTo: [],
  bcc: [],
  messageId: null,
  inReplyTo: null,
  references: [],
  original: null,
};

// A server with one mailbox, which the admin can use.
export async function createMailServer(connections: Partial<Connections>) {
  const server = await createTestServer({}, testEnv, {
    checkLogin: () => Promise.resolve(undefined),
    ...connections,
  });
  await createAdmin(server);
  const admin = await createClient(server.app, jane.email, jane.password);
  await admin.send("POST", "/api/domains", mailDomainInput);
  await admin.send("POST", "/api/mailboxes", {
    address: "support@example.com",
    displayName: "Support",
    password: "mailbox-password",
  });
  const [mailbox] = await admin.get<Mailbox[]>("/api/mailboxes");
  const mailboxId = mailbox?.id ?? "";
  return { server, admin, mailboxId, url: `/api/my-mailboxes/${mailboxId}` };
}
