import type { Mailbox } from "@hamptermail/shared";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { clickButton, installFakeApi, renderApp, slow } from "../../testing/fake-api.js";
import { fakeMessage } from "../../testing/fake-mail.js";

const support: Mailbox = {
  id: "support",
  address: "support@example.com",
  displayName: "Support",
  access: [],
};

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function setUp(address: string) {
  const api = installFakeApi({
    mailboxes: [support],
    messages: [fakeMessage({ uid: 1, subject: "Order 12" })],
    // The same number as the one in the inbox, because every folder counts for itself.
    elsewhere: [
      { ...fakeMessage({ uid: 1, subject: "Order 7", seen: false }), folder: "Trash" },
      { ...fakeMessage({ uid: 5, subject: "Order 9" }), folder: "Sent" },
    ],
  });
  return { api, router: renderApp(address) };
}

async function results() {
  const list = await screen.findByRole("list", { name: "Search results" }, slow);
  return within(list).getAllByRole("link");
}

describe("searching in all folders", () => {
  it("offers it when this folder has nothing, and says where everything is", async () => {
    const { router } = setUp("/mail/support?search=Order+7");
    await screen.findByText("Nothing found.", {}, slow);
    clickButton("Search all folders");

    const [found, ...others] = await results();
    expect(others).toEqual([]);
    expect(found?.textContent).toContain("Trash");
    expect(screen.getByRole("heading", { name: "All folders" })).toBeDefined();

    // Emptying the search brings the folder back.
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "" } });
    await screen.findByRole("list", { name: "Messages" });
    expect(router.state.location.search).toEqual({ folder: "INBOX" });
  });

  it("opens a message in its own folder and keeps the results", async () => {
    const { api, router } = setUp("/mail/support?search=Order&everywhere=true");
    const trashed = (await results())[1];
    expect(trashed?.textContent).toContain("Unread");
    fireEvent.click(trashed ?? document.body);

    await waitFor(() => {
      expect(router.state.location.search).toMatchObject({ folder: "Trash", message: 1 });
    });
    await waitFor(() => {
      expect(api.requests.some(({ route }) => route.includes("/messages/1?folder=Trash"))).toBe(
        true,
      );
    });
    const rows = await results();
    expect(rows).toHaveLength(3);
    expect(rows.map((row) => row.getAttribute("aria-current"))).toEqual(["false", "page", "false"]);
    // Read right away, and only that one.
    await waitFor(() => {
      expect(rows[1]?.textContent).not.toContain("Unread");
    });

    fireEvent.keyDown(document.body, { key: "j" });
    await waitFor(() => {
      expect(router.state.location.search).toMatchObject({ folder: "Sent", message: 5 });
    });
  });
});
