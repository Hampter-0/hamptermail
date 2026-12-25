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
import { installFakeLayout } from "../../testing/fake-layout.js";
import { fakeMessage } from "../../testing/fake-mail.js";
import { sendTimes, toFieldValue } from "./send-times.js";

const support: Mailbox = {
  id: "support",
  address: "support@example.com",
  displayName: "Support",
  access: [],
};
const sendAt = "2030-01-07T08:00:00.000Z";

beforeEach(installFakeLayout);

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function open(search: string, state: Partial<FakeApiState> = {}) {
  const messages = [fakeMessage({ uid: 7, subject: "Offer" })];
  const api = installFakeApi({ mailboxes: [support], messages, ...state });
  renderApp(`/mail/support${search}`);
  return api;
}

async function openMenu() {
  fireEvent.keyDown(screen.getByRole("button", { name: "Send later" }), { key: "Enter" });
  return screen.findByRole("menu");
}

describe("times to pick", () => {
  function labels(now: Date) {
    return sendTimes(now).map(({ label, time }) => `${label} ${toFieldValue(time)}`);
  }

  it("fits the moment you're writing", () => {
    // A Wednesday.
    expect(labels(new Date(2026, 11, 23, 10))).toEqual([
      "This evening 2026-12-23T18:00",
      "Tomorrow morning 2026-12-24T08:00",
      "Monday morning 2026-12-28T08:00",
    ]);
    // On Sunday evening, tomorrow is Monday.
    expect(labels(new Date(2026, 11, 27, 20))).toEqual(["Tomorrow morning 2026-12-28T08:00"]);
    expect(labels(new Date(2026, 11, 28, 20)).at(-1)).toBe("Monday morning 2027-01-04T08:00");
  });
});

describe("sending later", () => {
  it("saves a draft and plans it", async () => {
    const api = open("");
    fireEvent.click(await screen.findByRole("button", { name: "New" }, slow));
    await screen.findByLabelText("Message text", {}, slow);
    fill("To", "ada@example.org");
    const menu = await openMenu();
    fireEvent.click(within(menu).getByRole("menuitem", { name: /^Tomorrow morning/ }));

    await screen.findByText(/^Goes out .* Until then it's in your drafts\.$/);
    expect(api.drafts).toHaveLength(1);
    expect(api.sent).toHaveLength(0);
    expect(api.scheduled).toMatchObject([{ draftUid: 101 }]);
    expect(new Date(api.scheduled[0]?.sendAt ?? "").getHours()).toBe(8);
    expect(screen.queryByLabelText("Message text")).toBeNull();
  });

  it("takes a time of your own, but not one that has passed", async () => {
    const api = open("");
    fireEvent.click(await screen.findByRole("button", { name: "New" }, slow));
    await screen.findByLabelText("Message text", {}, slow);
    fill("To", "ada@example.org");
    const menu = await openMenu();
    fireEvent.click(within(menu).getByRole("menuitem", { name: "Pick a date and time" }));
    await screen.findByRole("dialog", { name: "Send later" });
    fill("Date and time", "2020-01-01T10:00");
    clickButton("Plan it");
    expect(await screen.findByText("This time has passed already")).toBeDefined();

    fill("Date and time", "2030-01-07T10:30");
    clickButton("Plan it");
    await waitFor(() => {
      expect(api.scheduled).toEqual([
        { draftUid: 101, sendAt: new Date(2030, 0, 7, 10, 30).toISOString(), problem: null },
      ]);
    });
  });

  it("shows when a draft goes out, and can stop it", async () => {
    const api = open("?folder=Drafts&message=7", {
      scheduled: [{ draftUid: 7, sendAt, problem: null }],
    });
    expect(await screen.findByLabelText(/^Goes out/, {}, slow)).toBeDefined();
    fireEvent.click(await screen.findByRole("button", { name: "Don't send" }));
    await waitFor(() => {
      expect(screen.queryByRole("button", { name: "Don't send" })).toBeNull();
    });
    expect(api.scheduled).toEqual([]);
  });

  it("isn't planned anymore once you change it", async () => {
    const api = open("?folder=Drafts&message=7", {
      scheduled: [{ draftUid: 7, sendAt, problem: null }],
    });
    fireEvent.click(await screen.findByRole("button", { name: "Edit draft" }, slow));
    await screen.findByText(/^This isn't planned anymore/);
    expect(api.scheduled).toEqual([]);
  });

  it("says why it didn't go out", async () => {
    open("?folder=Drafts&message=7", { scheduled: [{ draftUid: 7, sendAt, problem: "REFUSED" }] });
    expect((await screen.findByRole("alert", {}, slow)).textContent).toContain("refused it");
  });
});
