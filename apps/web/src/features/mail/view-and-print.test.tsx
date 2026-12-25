import type { Mailbox } from "@hamptermail/shared";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { installFakeApi, renderApp, slow } from "../../testing/fake-api.js";
import { fakeMessage } from "../../testing/fake-mail.js";
import { previewKind } from "./attachment-kind.js";
import { printDocument } from "./print-message.js";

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

function file(name: string, type: string, size = 100) {
  return { part: "2", name, type, size };
}

describe("looking at attachments", () => {
  it("knows what it can show", () => {
    expect(previewKind(file("a.png", "image/png"))).toBe("image");
    expect(previewKind(file("a.heic", "image/heic"))).toBeUndefined();
    expect(previewKind(file("page.html", "text/html"))).toBeUndefined();
    expect(previewKind(file("list.csv", "application/octet-stream"))).toBe("text");
    expect(previewKind(file("big.txt", "text/plain", 5_000_000))).toBeUndefined();
    // Not in every browser.
    expect(previewKind(file("a.pdf", "application/pdf"))).toBeUndefined();
    vi.stubGlobal("navigator", { pdfViewerEnabled: true });
    expect(previewKind(file("a.PDF", "application/octet-stream"))).toBe("pdf");
  });

  it("shows an image, and can still download it", async () => {
    const message = fakeMessage({ uid: 1, attachments: [file("cat.png", "image/png")] });
    installFakeApi({ mailboxes: [support], messages: [message] });
    renderApp("/mail/support?message=1");
    fireEvent.click(await screen.findByRole("button", { name: /cat\.png/ }, slow));

    const url = "/api/my-mailboxes/support/messages/1/attachments/2?folder=INBOX";
    const dialog = await screen.findByRole("dialog", { name: "cat.png" });
    expect(within(dialog).getByRole("img").getAttribute("src")).toBe(url);
    expect(within(dialog).getByRole("link", { name: "Download" }).getAttribute("href")).toBe(url);
  });
});

describe("printing", () => {
  it("puts the sender on top as text, and keeps scripts and hidden images out", () => {
    const message = fakeMessage({
      uid: 1,
      subject: "<b>Offer</b>",
      from: [{ name: "<img src=x>", address: "ada@example.org" }],
      html: '<p>Hi</p><script>alert(1)</script><img src="https://shop.example/a.png">',
    });
    const page = new DOMParser().parseFromString(printDocument(message, false), "text/html");
    expect(page.querySelector("h1")?.textContent).toBe("<b>Offer</b>");
    expect(page.body.textContent).toContain("From: <img src=x> <ada@example.org>");
    expect(page.querySelector("script")).toBeNull();
    const policy = page.querySelector("meta[http-equiv]")?.getAttribute("content");
    expect(policy).not.toMatch(/img-src[^;]* https:/);
    expect(printDocument(message, true)).toMatch(/img-src[^;"]* https:/);
  });

  it("opens the print window from the toolbar", async () => {
    installFakeApi({ mailboxes: [support], messages: [fakeMessage({ uid: 1, subject: "Offer" })] });
    renderApp("/mail/support?message=1");
    fireEvent.click(await screen.findByRole("button", { name: "Print" }, slow));
    await waitFor(() => {
      const frame = document.querySelector("iframe[aria-hidden]");
      expect(frame?.getAttribute("srcdoc")).toContain("Hello there");
      expect(frame?.getAttribute("sandbox")).not.toContain("allow-scripts");
    });
  });
});
