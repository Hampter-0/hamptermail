import type { Mailbox } from "@hamptermail/shared";
import { act, cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { installFakeApi, renderApp, slow } from "../../testing/fake-api.js";
import { FakeEventSource } from "../../testing/fake-event-source.js";
import { fakeMessage } from "../../testing/fake-mail.js";
import { FakeNotification, installFakeNotifications } from "../../testing/fake-notifications.js";

const support: Mailbox = {
  id: "support",
  address: "support@example.com",
  displayName: "Support",
  access: [],
};
const switchName = "Show notifications for new mail";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function openSettings() {
  const api = installFakeApi({ mailboxes: [support], messages: [fakeMessage({ uid: 1 })] });
  const router = renderApp("/settings/notifications");
  return { api, router };
}

describe("notifications", () => {
  it("shows new mail while the tab is hidden, and opens it", async () => {
    installFakeNotifications();
    const { api, router } = openSettings();
    fireEvent.click(await screen.findByLabelText(switchName, {}, slow));
    expect(await screen.findByLabelText("Support")).toBeDefined();
    expect(FakeNotification.shown.map(({ title }) => title)).toEqual(["Notifications are on"]);
    // It looks at what's there first.
    await waitFor(() => {
      expect(api.requests.some(({ route }) => route.includes("/messages?"))).toBe(true);
    });

    vi.spyOn(document, "hasFocus").mockReturnValue(false);
    vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
    document.dispatchEvent(new Event("visibilitychange"));
    // The only tab, so it keeps listening.
    expect(FakeEventSource.opened.at(-1)?.readyState).toBe(1);
    api.messages.push(fakeMessage({ uid: 2, seen: false }));
    act(() => {
      FakeEventSource.opened.at(-1)?.mail("support");
    });
    await waitFor(() => {
      expect(FakeNotification.shown.at(-1)?.title).toBe("Ada Vos");
    });
    await waitFor(() => {
      expect(document.title).toBe("(1) Notifications - Hamptermail");
    });

    FakeNotification.shown.at(-1)?.dispatchEvent(new Event("click"));
    await waitFor(() => {
      expect(router.state.location.search).toMatchObject({ message: 2 });
    });
  });

  it("explains what to do when the browser blocks them", async () => {
    installFakeNotifications();
    FakeNotification.answer = "denied";
    openSettings();
    const toggle = await screen.findByLabelText<HTMLInputElement>(switchName, {}, slow);
    fireEvent.click(toggle);
    expect((await screen.findByRole("alert")).textContent).toContain("blocks notifications");
    expect(toggle.checked).toBe(false);
  });

  it("says so when the browser doesn't have them", async () => {
    openSettings();
    expect(await screen.findByText(/can't show notifications here/, {}, slow)).toBeDefined();
  });
});
