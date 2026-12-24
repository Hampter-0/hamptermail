import { describe, expect, it } from "vitest";
import { parseSieveResponse } from "./sieve-response.js";

function parse(text: string) {
  return parseSieveResponse(Buffer.from(text));
}

describe("answers of the filter server", () => {
  it("reads a list of scripts", () => {
    const answer = '"OK"\r\n"my \\"best\\" script" ACTIVE\r\nOK "Listscripts completed."\r\n';
    const parsed = parse(answer);
    expect(parsed?.response.ok).toBe(true);
    expect(parsed?.response.lines.map((line) => line.map(({ text }) => text))).toEqual([
      ["OK"],
      ['my "best" script', "ACTIVE"],
    ]);
    expect(parsed?.used).toBe(answer.length);
  });

  it("counts a script in bytes and doesn't stop at an OK inside it", () => {
    const script = "# Zoë\r\nOK\r\n";
    const size = String(Buffer.byteLength(script));
    const parsed = parse(`{${size}}\r\n${script}\r\nOK\r\n`);
    expect(parsed?.response.lines[0]?.[0]?.text).toBe(script);
  });

  it("waits for the rest", () => {
    expect(parse('"one"\r\n')).toBeUndefined();
    expect(parse("{10}\r\nhalf")).toBeUndefined();
    expect(parse("OK")).toBeUndefined();
  });

  it("reads why something was refused", () => {
    expect(parse('NO (QUOTA/MAXSIZE) "Too big"\r\n')?.response).toMatchObject({
      ok: false,
      message: "Too big",
    });
    expect(parse("NO {5}\r\nline \r\n")?.response).toMatchObject({ ok: false, message: "line " });
  });
});
