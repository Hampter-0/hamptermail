import { describe, expect, it } from "vitest";
import { mailboxName } from "./mailbox-name.js";

const noreply = { address: "noreply@example.com", displayName: "Noreply" };
const other = { address: "noreply@example.org", displayName: "Noreply" };
const billing = { address: "billing@example.com", displayName: "Billing" };

describe("mailboxName", () => {
  it("only uses the address when two mailboxes have the same name", () => {
    const all = [noreply, other, billing];
    expect(mailboxName(noreply, all)).toBe("noreply@example.com");
    expect(mailboxName(other, all)).toBe("noreply@example.org");
    expect(mailboxName(billing, all)).toBe("Billing");
  });
});
