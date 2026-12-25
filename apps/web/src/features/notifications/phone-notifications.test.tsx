import type { Mailbox } from "@hamptermail/shared";
import { act, cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { installFakeApi, renderApp, slow } from "../../testing/fake-api.js";
import { FakeEventSource } from "../../testing/fake-event-source.js";
import { installFakePhone } from "../../testing/fake-phone.js";

const support: Mailbox = {
  id: "support",
  address: "support@example.com",
  displayName: "Support",
  access: [],
};
const switchName = "Show notifications for new mail";

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
});

describe("notifications in the app", () => {
  it("lets the phone do it", async () => {
    installFakeApi({ mailboxes: [support] });
    const phone = installFakePhone();
    renderApp("/settings/notifications");
    fireEvent.click(await screen.findByLabelText(switchName, {}, slow));
    await waitFor(() => {
      expect(phone).toHaveBeenCalledWith("Phone", "setNotifications", {
        isOn: true,
        staysConnected: true,
        muted: [],
      });
    });

    act(() => {
      FakeEventSource.opened.at(-1)?.mail("support");
    });
    expect(phone).toHaveBeenLastCalledWith("Phone", "checkMail", {});

    fireEvent.click(screen.getByLabelText("Support"));
    await waitFor(() => {
      expect(phone).toHaveBeenLastCalledWith("Phone", "setNotifications", {
        isOn: true,
        staysConnected: true,
        muted: ["support"],
      });
    });
  });

  it("can look now and then instead of staying connected", async () => {
    installFakeApi({ mailboxes: [support] });
    const phone = installFakePhone();
    renderApp("/settings/notifications");
    fireEvent.click(await screen.findByLabelText(switchName, {}, slow));
    fireEvent.click(await screen.findByLabelText("Show new mail right away"));
    await waitFor(() => {
      expect(phone).toHaveBeenLastCalledWith("Phone", "setNotifications", {
        isOn: true,
        staysConnected: false,
        muted: [],
      });
    });
  });

  it("has nothing to choose when the server sends push messages", async () => {
    installFakeApi({ mailboxes: [support] });
    installFakePhone({ pushes: true });
    renderApp("/settings/notifications");
    fireEvent.click(await screen.findByLabelText(switchName, {}, slow));
    expect(await screen.findByLabelText("Support")).toBeDefined();
    expect(screen.queryByLabelText("Show new mail right away")).toBeNull();
  });

  it("explains what to do when the phone blocks them", async () => {
    installFakeApi({ mailboxes: [support] });
    installFakePhone({ isAllowed: false });
    renderApp("/settings/notifications");
    fireEvent.click(await screen.findByLabelText(switchName, {}, slow));
    expect(await screen.findByText(/Your phone blocks notifications/)).toBeDefined();
    expect(screen.getByLabelText<HTMLInputElement>(switchName).checked).toBe(false);
  });
});
