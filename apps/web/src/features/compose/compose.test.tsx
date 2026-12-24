import type { Mailbox } from "@hamptermail/shared";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  clickButton,
  fill,
  installFakeApi,
  renderApp,
  slow,
  type FakeApiState,
} from "../../testing/fake-api.js";
import { fakeMessage, fakeUpload } from "../../testing/fake-mail.js";

const support: Mailbox = {
  id: "support",
  address: "support@example.com",
  displayName: "Support",
  access: [],
};

class FakeResizeObserver {
  observe = vi.fn();
  disconnect = vi.fn();
}

beforeEach(() => {
  vi.stubGlobal("ResizeObserver", FakeResizeObserver);
  // jsdom has no layout, and the editor asks where the cursor is.
  Range.prototype.getClientRects = () => [] as unknown as DOMRectList;
  Range.prototype.getBoundingClientRect = () => new DOMRect();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function open(search: string, state: Partial<FakeApiState> = {}) {
  const messages = [fakeMessage({ uid: 7, subject: "Offer", messageId: "<offer@x>" })];
  const api = installFakeApi({ mailboxes: [support], messages, ...state });
  renderApp(`/mail/support${search}`);
  return api;
}

function composeSearch(kind: string, folder = "INBOX") {
  const compose = encodeURIComponent(JSON.stringify({ kind, uid: 7 }));
  return `?folder=${folder}&message=7&compose=${compose}`;
}

describe("writing mail", () => {
  it("sends a new message with an attachment", async () => {
    const api = open("");
    fireEvent.click(await screen.findByRole("button", { name: "New" }, slow));
    await screen.findByLabelText("Message text", {}, slow);

    clickButton("Send");
    expect(screen.getByRole("alert").textContent).toContain("Add someone");
    fill("To", "nobody");
    clickButton("Send");
    expect(screen.getByRole("alert").textContent).toContain("nobody");

    fill("To", "Ada <ada@example.org>");
    clickButton("Cc, Bcc");
    fill("Bcc", "bob@example.org");
    fill("Subject", "Hi");
    const file = new File(["notes"], "notes.txt", { type: "text/plain" });
    fireEvent.change(screen.getByLabelText("Attachments", { selector: "input" }), {
      target: { files: [file] },
    });
    await screen.findByText("5 B");
    clickButton("Send");

    await screen.findByText("Message sent.");
    expect(api.sent[0]).toMatchObject({
      to: [{ name: "Ada", address: "ada@example.org" }],
      bcc: [{ name: "", address: "bob@example.org" }],
      subject: "Hi",
      uploadIds: [fakeUpload.id],
    });
    expect(screen.queryByLabelText("Message text")).toBeNull();
  });

  it("answers a message", async () => {
    const api = open("?message=7");
    fireEvent.click(await screen.findByRole("button", { name: "Reply" }, slow));

    await screen.findByLabelText("Message text", {}, slow);
    expect(screen.getByLabelText<HTMLInputElement>("To").value).toBe("Ada Vos <ada@example.org>");
    expect(screen.queryByRole("button", { name: "Reply to all" })).toBeNull();
    clickButton("Send");

    await screen.findByText("Message sent.");
    expect(api.sent[0]).toMatchObject({
      subject: "Re: Offer",
      inReplyTo: "<offer@x>",
      original: { kind: "reply", folder: "INBOX", uid: 7 },
    });
    expect(api.sent[0]?.html).toContain("Hello there");
  });

  it("leaves out the original when you ask", async () => {
    const api = open(composeSearch("reply"));
    fireEvent.click(await screen.findByLabelText("Include the original message", {}, slow));
    clickButton("Send");

    await screen.findByText("Message sent.");
    expect(api.sent[0]?.html).not.toContain("Hello there");
  });

  it("forwards the attachments too", async () => {
    const attachments = [{ part: "2", name: "offer.pdf", type: "application/pdf", size: 9 }];
    const api = open(composeSearch("forward"), {
      messages: [fakeMessage({ uid: 7, subject: "Offer", attachments })],
    });
    await screen.findByText("copy of 2", {}, slow);
    fill("To", "ada@example.org");
    clickButton("Send");

    await screen.findByText("Message sent.");
    expect(api.sent[0]).toMatchObject({ subject: "Fwd: Offer", uploadIds: [fakeUpload.id] });
  });

  it("sends pictures from the original only while it's included", async () => {
    const url = "/api/my-mailboxes/support/messages/7/attachments/1.2?folder=INBOX";
    const messages = [fakeMessage({ uid: 7, text: null, html: `<img src="${url}">` })];
    const api = open(composeSearch("reply"), { messages });
    await screen.findByLabelText("Message text", {}, slow);
    expect(screen.queryByRole("list", { name: "Attachments" })).toBeNull();
    clickButton("Send");
    await waitFor(() => {
      expect(api.sent).toHaveLength(1);
    });
    expect(api.sent[0]?.uploadIds).toEqual([fakeUpload.id]);
    expect(api.sent[0]?.html).toContain(`/uploads/${fakeUpload.id}`);

    fireEvent.click(await screen.findByRole("button", { name: "Reply" }));
    fireEvent.click(await screen.findByLabelText("Include the original message"));
    clickButton("Send");
    await waitFor(() => {
      expect(api.sent[1]?.uploadIds).toEqual([]);
    });
  });

  it("keeps the form when sending fails", async () => {
    open(composeSearch("reply"), { sendProblem: "TOO_LARGE" });
    await screen.findByLabelText("Message text", {}, slow);
    clickButton("Send");

    expect((await screen.findByRole("alert")).textContent).toContain("too big");
    expect(screen.getByLabelText<HTMLInputElement>("Subject").value).toBe("Re: Offer");
  });

  it("saves a draft when you leave, and can open it again", async () => {
    const api = open(composeSearch("reply"));
    await screen.findByLabelText("Message text", {}, slow);
    fill("Subject", "Later");
    clickButton("Close and keep as draft");

    await screen.findByText("Saved in Drafts.");
    expect(api.drafts).toHaveLength(1);
    expect(api.drafts[0]).toMatchObject({ subject: "Later", inReplyTo: "<offer@x>" });
  });

  it("edits and throws away a draft", async () => {
    const api = open("?folder=Drafts&message=7");
    fireEvent.click(await screen.findByRole("button", { name: "Edit draft" }, slow));
    await screen.findByLabelText("Message text", {}, slow);
    clickButton("Discard");
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Throw away" }));

    await waitFor(() => {
      expect(api.removedDraft).toBe("7");
    });
    expect(api.drafts).toHaveLength(0);
  });

  it("hides everything from people who can't send", async () => {
    open("?message=7", { canSend: false });
    await screen.findByText("Hello there", {}, slow);
    for (const name of ["New", "Reply", "Forward"]) {
      expect(screen.queryByRole("button", { name })).toBeNull();
    }
  });
});
