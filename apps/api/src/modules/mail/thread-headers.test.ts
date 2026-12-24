import { describe, expect, it } from "vitest";
import { ORIGINAL_HEADER, originalToHeader, threadOf } from "./thread-headers.js";

function threadFrom(headers: string) {
  return threadOf({ seq: 1, uid: 1, headers: Buffer.from(headers) });
}

describe("threadOf", () => {
  it("reads references over several lines", () => {
    const { references } = threadFrom(
      "Subject: x\r\nReferences: <a@x>\r\n <b@x>\r\n\t<c@x>\r\n\r\n",
    );
    expect(references).toEqual(["<a@x>", "<b@x>", "<c@x>"]);
  });

  it("remembers the original, even when the header was folded", () => {
    const original = { kind: "reply" as const, folder: "Clients.Acme & Zoë", uid: 7 };
    const value = originalToHeader(original);
    const folded = `${ORIGINAL_HEADER}: ${value.slice(0, 20)}\r\n ${value.slice(20)}\r\n`;
    expect(threadFrom(folded).original).toEqual(original);
  });

  it("ignores nonsense", () => {
    expect(threadFrom(`${ORIGINAL_HEADER}: %7Bnope\r\n`).original).toBeNull();
    expect(threadFrom("").references).toEqual([]);
  });
});
