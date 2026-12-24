import { describe, expect, it } from "vitest";
import { fakeMessage } from "../../testing/fake-mail.js";
import { recipientsFor, startFrom } from "./compose-start.js";
import { joinQuote, splitQuote } from "./quote.js";

const own = "Support@example.com";
const people = (...addresses: string[]) => addresses.map((address) => ({ name: "", address }));

describe("recipientsFor", () => {
  const message = fakeMessage({
    uid: 1,
    from: people("ada@example.org"),
    to: people("support@example.com", "bob@example.org"),
    cc: people("carol@example.org", "Ada@example.org"),
  });

  it("answers everyone once, but not yourself", () => {
    expect(recipientsFor("reply", message, own)).toEqual({ to: "ada@example.org", cc: "" });
    expect(recipientsFor("replyAll", message, own)).toEqual({
      to: "ada@example.org, bob@example.org",
      cc: "carol@example.org",
    });
  });

  it("uses the reply address, and your own recipients for mail you sent", () => {
    const list = { ...message, replyTo: people("list@example.org") };
    expect(recipientsFor("reply", list, own).to).toBe("list@example.org");
    const sent = { ...message, from: people("support@example.com"), to: people("bob@example.org") };
    expect(recipientsFor("reply", sent, own).to).toBe("bob@example.org");
  });
});

describe("startFrom", () => {
  it("keeps a reply in the conversation", () => {
    const message = fakeMessage({
      uid: 7,
      subject: "RE: Offer",
      messageId: "<b@x>",
      references: ["<a@x>"],
    });
    const { thread, fields } = startFrom("reply", { message, folder: "Clients", ownAddress: own });

    expect(thread).toEqual({
      inReplyTo: "<b@x>",
      references: ["<a@x>", "<b@x>"],
      original: { kind: "reply", folder: "Clients", uid: 7 },
    });
    expect(fields.subject).toBe("RE: Offer");
  });

  it("escapes and cleans what it quotes", () => {
    const text = fakeMessage({ uid: 1, text: "<b>1 < 2</b>" });
    const html = fakeMessage({
      uid: 1,
      html: '<style>p{color:red}</style><p onclick="x()">Hi</p><script>1</script>',
      text: null,
    });
    const source = { folder: "INBOX", ownAddress: own };

    expect(startFrom("reply", { ...source, message: text }).fields.quote).toContain(
      "&lt;b&gt;1 &lt; 2&lt;/b&gt;",
    );
    expect(startFrom("forward", { ...source, message: html }).fields.quote).toMatch(/<p>Hi<\/p>$/);
  });

  it("opens a plain text draft of another mail app", () => {
    const message = fakeMessage({ uid: 5, text: "One\r\n\r\nTwo\r\n" });
    const start = startFrom("draft", { message, folder: "Drafts", ownAddress: own });
    expect(start.fields.html).toBe("<p>One</p><p></p><p>Two</p>");
    expect(start.draftUid).toBe(5);
  });
});

describe("quotes", () => {
  it("splits what it joined, with older quotes inside", () => {
    const older = joinQuote("<p>first</p>", "<p>oldest</p>");
    const quote = `<blockquote>${older}</blockquote>`;
    const html = "<p>One</p><p></p><p>Two</p>";
    const joined = joinQuote(html, quote);
    expect(joined).toContain("<p><br></p>");
    expect(splitQuote(joined)).toEqual({ html, quote });
    expect(splitQuote(joinQuote(html, null))).toEqual({ html, quote: null });
  });
});
