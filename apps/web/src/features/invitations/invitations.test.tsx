import type { Invitation, Mailbox } from "@hamptermail/shared";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { clickButton, installFakeApi, renderApp, slow } from "../../testing/fake-api.js";
import { fakeMessage } from "../../testing/fake-mail.js";
import { formatEventTime, isOver } from "./event-time.js";

const support: Mailbox = {
  id: "support",
  address: "support@example.com",
  displayName: "Support",
  access: [],
};

const lunch: Invitation = {
  kind: "request",
  title: "Lunch",
  start: "2099-01-05T09:00:00.000Z",
  end: "2099-01-05T10:00:00.000Z",
  allDay: false,
  repeats: false,
  location: "Room 2",
  organizer: { name: "Ada Vos", address: "ada@example.org" },
  canAnswer: true,
  answer: null,
  part: "1.3",
};

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

async function open(change: Partial<Invitation> = {}, state = {}) {
  const invitation = { ...lunch, ...change };
  const api = installFakeApi({
    mailboxes: [support],
    messages: [fakeMessage({ uid: 1, invitation })],
    ...state,
  });
  renderApp("/mail/support?message=1");
  await screen.findByRole("region", { name: "Invitation" }, slow);
  return api;
}

function button(name: string) {
  return screen.getByRole("button", { name });
}

describe("an invitation", () => {
  it("sends your answer, and lets you change it", async () => {
    const api = await open();
    expect(screen.getByText("Room 2")).toBeDefined();
    expect(screen.getByText("Your answer goes to Ada Vos.")).toBeDefined();
    clickButton("Accept");
    await screen.findByText("This mailbox accepted this. You can still change it.");
    expect(api.requests).toContainEqual({
      route: "POST /api/my-mailboxes/support/messages/1/invitation?folder=INBOX",
      body: { answer: "accepted" },
    });
    expect(button("Accept").getAttribute("aria-pressed")).toBe("true");
    clickButton("Decline");
    await screen.findByText("This mailbox declined this. You can still change it.");
  });

  it("says when the answer didn't go out", async () => {
    await open({}, { sendProblem: "UNREACHABLE" });
    clickButton("Maybe");
    expect((await screen.findByRole("alert")).textContent).toContain("Could not reach");
    expect(button("Maybe").getAttribute("aria-pressed")).toBe("false");
  });

  it("gives you the file for your own calendar", async () => {
    await open();
    const link = screen.getByRole("link", { name: "Add to your calendar" });
    expect(link.getAttribute("href")).toBe(
      "/api/my-mailboxes/support/messages/1/attachments/1.3?folder=INBOX",
    );
  });

  it("has nothing to answer when it's cancelled, over, or you can't send", async () => {
    await open({ kind: "cancelled", canAnswer: false });
    expect(screen.getByText("This was cancelled.")).toBeDefined();
    expect(screen.queryByText("Accept")).toBeNull();
    cleanup();
    await open({ start: "2020-01-05T09:00:00.000Z", end: null });
    expect(screen.getByText("This is already over.")).toBeDefined();
    expect(screen.queryByText("Accept")).toBeNull();
    cleanup();
    await open({}, { canSend: false });
    expect(screen.queryByText("Accept")).toBeNull();
  });
});

describe("the time of a meeting", () => {
  it("keeps whole days on the right day", () => {
    const day = { start: "2027-01-05", end: "2027-01-05", allDay: true };
    expect(formatEventTime(day)).toContain("5");
    expect(formatEventTime(day)).not.toContain(":");
    expect(isOver(day, new Date(2027, 0, 5, 23))).toBe(false);
    expect(isOver(day, new Date(2027, 0, 6, 1))).toBe(true);
    expect(formatEventTime({ ...day, end: "2027-01-07" })).toMatch(/5.*7/);
  });
});
