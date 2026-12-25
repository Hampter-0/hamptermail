import type { Mailbox, Message } from "@hamptermail/shared";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clickButton, installFakeApi, renderApp, slow } from "../../testing/fake-api.js";
import { fakeMessage } from "../../testing/fake-mail.js";

const support: Mailbox = {
  id: "support",
  address: "support@example.com",
  displayName: "Support",
  access: [],
};

beforeEach(() => {
  // jsdom has no layout, so there is nothing to observe.
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe = vi.fn();
      disconnect = vi.fn();
    },
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

async function openMailbox(messages: Message[], search = "") {
  const api = installFakeApi({ mailboxes: [support], messages });
  const router = renderApp(`/mail/support${search}`);
  await screen.findByRole("list", { name: "Messages" }, slow);
  return { api, router };
}

function rows() {
  return within(screen.getByRole("list", { name: "Messages" })).getAllByRole("link");
}

describe("mail", () => {
  it("shows the folders and the newest messages, and loads older ones", async () => {
    await openMailbox([1, 2, 3].map((uid) => fakeMessage({ uid, seen: uid !== 3 })));

    expect(rows().map((row) => row.textContent)).toMatchObject([
      expect.stringContaining("Message 3"),
      expect.stringContaining("Message 2"),
    ]);
    const inbox = await screen.findByRole("link", { name: /Inbox/ });
    expect(within(inbox).getByLabelText("1 unread")).toBeDefined();

    clickButton("Load older messages");
    await screen.findByText("Message 1");
    expect(screen.queryByRole("button", { name: "Load older messages" })).toBeNull();
  });

  it("marks a message as read when you open it", async () => {
    const { api } = await openMailbox([
      fakeMessage({ uid: 1, seen: false, text: "See https://example.org/a." }),
    ]);

    fireEvent.click(screen.getByText("Message 1"));

    const link = await screen.findByRole("link", { name: "https://example.org/a" });
    expect(link.getAttribute("rel")).toBe("noopener noreferrer");
    await waitFor(() => {
      expect(api.messages[0]?.seen).toBe(true);
    });
    expect(within(screen.getByRole("list", { name: "Messages" })).queryByText("Unread")).toBeNull();
  });

  it("keeps a message unread after marking it so", async () => {
    const { api, router } = await openMailbox([fakeMessage({ uid: 1 })], "?message=1");
    await screen.findByText("Hello there");

    clickButton("Mark as unread");

    await screen.findByText("Pick a message to read it.");
    expect(api.messages[0]?.seen).toBe(false);
    expect(router.state.location.search).toEqual({ folder: "INBOX" });
  });

  it("stars, filters and searches", async () => {
    await openMailbox(
      [1, 2].map((uid) => fakeMessage({ uid })),
      "?message=1",
    );
    await screen.findByText("Hello there");

    clickButton("Star");
    clickButton("Starred");
    await waitFor(() => {
      expect(rows()).toHaveLength(1);
    });

    clickButton("All");
    fireEvent.change(await screen.findByRole("searchbox"), { target: { value: "nowhere" } });
    fireEvent.submit(screen.getByRole("search"));
    expect(await screen.findByText("Nothing found.")).toBeDefined();
  });

  it("asks before loading images, and links to the attachments", async () => {
    const message = fakeMessage({
      uid: 1,
      text: null,
      html: '<img src="https://shop.example/a.png">',
      attachments: [{ part: "2", name: "Invoice.pdf", type: "application/pdf", size: 2048 }],
    });
    await openMailbox([message], "?message=1");
    const frame = await screen.findByTitle("Message");
    expect(frame.getAttribute("sandbox")).not.toContain("allow-scripts");
    expect(frame.getAttribute("srcdoc")).not.toMatch(/img-src[^;]* https:( |;)/);

    clickButton("Show images");

    expect(frame.getAttribute("srcdoc")).toMatch(/img-src[^;]* https: http:;/);
    expect(screen.getByRole("link", { name: /Invoice\.pdf/ }).getAttribute("href")).toBe(
      "/api/my-mailboxes/support/messages/1/attachments/2?folder=INBOX",
    );
  });

  it("remembers whose images to show", async () => {
    const message = fakeMessage({
      uid: 1,
      from: [{ name: "Shop", address: "News@shop.example" }],
      text: null,
      html: '<img src="https://shop.example/a.png">',
    });
    const { api } = await openMailbox([message], "?message=1");
    const frame = await screen.findByTitle("Message");
    clickButton("Always for this sender");

    await waitFor(() => {
      expect(frame.getAttribute("srcdoc")).toMatch(/img-src[^;]* https: http:;/);
    });
    expect(api.preferences).toEqual({ imageSenders: ["news@shop.example"] });
  });

  it("warns about a sender that could be a fake, and keeps its images hidden", async () => {
    const message = fakeMessage({
      uid: 1,
      from: [{ name: "help@bank.example", address: "someone@evil.example" }],
      text: null,
      html: '<img src="https://evil.example/a.png">',
      warnings: ["MISLEADING_NAME"],
    });
    const messages = [message];
    installFakeApi({
      mailboxes: [support],
      messages,
      preferences: { imageSenders: ["someone@evil.example"] },
    });
    renderApp("/mail/support?message=1");

    const warning = await screen.findByRole("alert", {}, slow);
    expect(warning.textContent).toContain("came from someone@evil.example");
    expect(screen.getByRole("button", { name: "Show images" })).toBeDefined();
    expect(screen.queryByRole("button", { name: "Always for this sender" })).toBeNull();
  });

  it("explains what is wrong with the mail server and can try again", async () => {
    const api = installFakeApi({ mailboxes: [support], mailProblem: "WRONG_PASSWORD" });
    renderApp("/mail/support");
    await screen.findByText(/refused the saved password/, {}, slow);

    api.mailProblem = undefined;
    clickButton("Try again");

    expect(await screen.findByText("No messages here.")).toBeDefined();
  });
});
