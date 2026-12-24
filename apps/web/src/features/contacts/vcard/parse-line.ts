import { decodeQuotedPrintable } from "./quoted-printable.js";

export interface VcardLine {
  name: string;
  value: string;
}

// Such as: item1.EMAIL;TYPE="home,pref":ada@example.org
const LINE = /^(?:[\w-]+\.)?([\w-]+)((?:;(?:"[^"]*"|[^":])*)?):(.*)$/s;

export function parseLine(line: string): VcardLine | undefined {
  const [, name, params = "", value = ""] = LINE.exec(line) ?? [];
  if (!name) {
    return undefined;
  }
  if (!/;(?:ENCODING=)?QUOTED-PRINTABLE/i.test(params)) {
    return { name: name.toUpperCase(), value };
  }
  const charset = /;CHARSET="?([\w-]+)/i.exec(params)?.[1];
  return { name: name.toUpperCase(), value: decodeQuotedPrintable(value, charset) };
}

export function unescapeValue(value: string) {
  const text = value.replace(/\\(.)/gs, (_, char: string) => {
    if (char === "n" || char === "N") {
      return " ";
    }
    return char;
  });
  return text.replace(/\s+/g, " ").trim();
}

// Splits "Vos;Ada;;Dr.;", but not on a semicolon with a backslash.
export function splitValue(value: string) {
  const parts = value.match(/(?:\\.|[^;\\])*(?:;|$)/gs) ?? [];
  return parts.map((part) => unescapeValue(part.replace(/;$/, "")));
}
