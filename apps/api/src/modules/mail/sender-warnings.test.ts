import { describe, expect, it } from "vitest";
import { senderWarnings } from "./sender-warnings.js";

const bank = [{ name: "My Bank", address: "help@bank.example" }];

function warningsFor(...results: string[]) {
  const headers = results.map((result) => `Authentication-Results: ${result}\r\n`).join("");
  return senderWarnings(bank, headers);
}

describe("sender warnings", () => {
  it("warns when the mail server says it's a fake", () => {
    expect(
      warningsFor(
        'mail.example.com;\r\n\tdkim=none;\r\n\tspf=pass smtp.mailfrom=x@evil.example;\r\n\tdmarc=fail reason="No valid SPF" header.from=bank.example (policy=reject)',
      ),
    ).toEqual(["FAILED_CHECKS"]);
    expect(
      warningsFor("mail.example.com; spf=fail smtp.mailfrom=bank.example; dmarc=none"),
    ).toEqual(["FAILED_CHECKS"]);
  });

  it("stays quiet about normal mail", () => {
    expect(warningsFor()).toEqual([]);
    expect(warningsFor("mail.example.com; dkim=pass; spf=pass; dmarc=pass")).toEqual([]);
    // Forwarded: the address of the sender doesn't fit anymore, but the signature does.
    expect(warningsFor("mail.example.com; spf=fail; dkim=fail; dkim=pass; dmarc=pass")).toEqual([]);
    expect(warningsFor("mail.example.com; spf=softfail; dmarc=none")).toEqual([]);
    expect(warningsFor("mail.example.com; dmarc=pass (was dmarc=fail; before)")).toEqual([]);
  });

  it("reads SPF from its own line, like docker-mailserver writes it", () => {
    const spf = "Received-SPF: Fail (mailfrom) identity=mailfrom; client-ip=192.0.2.1\r\n";
    expect(senderWarnings(bank, spf)).toEqual(["FAILED_CHECKS"]);
    const signed = "Authentication-Results: mail.example.com; dkim=pass header.d=bank.example\r\n";
    expect(senderWarnings(bank, signed + spf)).toEqual([]);
  });

  it("combines the checks of our own server, and ignores what the sender added", () => {
    expect(
      warningsFor(
        "mail.example.com; dmarc=fail header.from=bank.example",
        "mail.example.com; dkim=none",
        "bank.example; dmarc=pass",
      ),
    ).toEqual(["FAILED_CHECKS"]);
    expect(warningsFor("mail.example.com; dmarc=pass", "relay.example; dmarc=fail")).toEqual([]);
  });

  it("notices a name that shows another address", () => {
    const address = "someone@evil.example";
    expect(senderWarnings([{ name: "help@bank.example", address }], "")).toEqual([
      "MISLEADING_NAME",
    ]);
    expect(senderWarnings([{ name: "Bank (Help@Evil.example)", address }], "")).toEqual([]);
    expect(senderWarnings([{ name: "Ada @ work", address }], "")).toEqual([]);
  });
});
