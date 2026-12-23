import type { MessageStructureObject } from "imapflow";
import { describe, expect, it } from "vitest";
import { messageBody } from "./message-body.js";
import { messageParts } from "./message-parts.js";

const plain = { part: "1.1", type: "text/plain", size: 10 };
const html = { part: "1.2", type: "text/html", size: 20 };
const logo = { part: "1.3", type: "image/png", id: "<logo@shop>", encoding: "base64", size: 780 };

function multipart(kind: string, ...childNodes: MessageStructureObject[]) {
  return { type: `multipart/${kind}`, childNodes };
}

describe("messageParts", () => {
  it("prefers HTML over plain text", () => {
    const { content, attachments } = messageParts(
      multipart("mixed", multipart("alternative", plain, multipart("related", html, logo))),
    );

    expect(content).toEqual([html]);
    expect(attachments).toEqual([
      { part: "1.3", name: "attachment", type: "image/png", size: 570, contentId: "logo@shop" },
    ]);
  });

  it("reads a message that is only text, and one that is split up", () => {
    expect(messageParts({ type: "text/plain", size: 5 }).content).toMatchObject([{ part: "1" }]);
    const second = { ...plain, part: "3" };
    expect(messageParts(multipart("mixed", plain, logo, second)).content).toHaveLength(2);
  });

  it("lists text files and forwarded messages as attachments", () => {
    const notes = { ...plain, disposition: "attachment" };
    const page = { ...html, parameters: { name: "page.html" } };
    const forwarded = {
      part: "4",
      type: "message/rfc822",
      envelope: { subject: "Inner" },
      childNodes: [html],
    };
    const { content, attachments } = messageParts(multipart("mixed", notes, page, forwarded));

    expect(content).toEqual([]);
    expect(attachments.map(({ name }) => name)).toEqual(["attachment", "page.html", "Inner.eml"]);
  });
});

describe("messageBody", () => {
  const image = { part: "2", name: "logo.png", type: "image/png", size: 1, contentId: "logo@shop" };

  it("points images in the text to the attachment, and lists only the others", () => {
    const other = { ...image, part: "3", contentId: "other" };
    const body = messageBody(
      [
        { type: "text/html", text: '<img src="cid:logo%40shop"><img src="cid:gone">' },
        { type: "text/plain", text: "a < b" },
      ],
      [image, other],
      (part) => `/files/${part}`,
    );

    expect(body.html).toContain('<img src="/files/2"><img src="cid:gone">');
    expect(body.html).toContain("a &lt; b");
    expect(body.attachments).toEqual([other]);
  });

  it("keeps plain text plain", () => {
    const content = [{ type: "text/plain" as const, text: "<b>hi</b>" }];
    expect(messageBody(content, [image], String)).toEqual({
      html: null,
      text: "<b>hi</b>",
      attachments: [image],
    });
  });
});
