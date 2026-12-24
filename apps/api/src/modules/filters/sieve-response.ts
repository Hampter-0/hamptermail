export interface SieveToken {
  text: string;
  // Off for quoted text, so a script called "OK" isn't mistaken for the end of an answer.
  bare: boolean;
}

export interface SieveResponse {
  ok: boolean;
  message: string;
  lines: SieveToken[][];
}

// Quoted text, the length of text that follows, a code in brackets, or a bare word.
const TOKEN = / *(?:"((?:[^"\\]|\\.)*)"|\{(\d+)\+?\}\r\n|(\([^)]*\))|([^\s"{(]+))/sy;

function utf8(bytes: string) {
  return Buffer.from(bytes, "latin1").toString("utf8");
}

function readToken(input: string, from: number) {
  TOKEN.lastIndex = from;
  const found = TOKEN.exec(input);
  if (!found) {
    return undefined;
  }
  const [, quoted, length, code, word] = found;
  const end = TOKEN.lastIndex;
  if (length !== undefined) {
    const textEnd = end + Number(length);
    if (textEnd > input.length) {
      return undefined;
    }
    return { token: { text: utf8(input.slice(end, textEnd)), bare: false }, end: textEnd };
  }
  if (quoted !== undefined) {
    return { token: { text: utf8(quoted.replace(/\\(.)/gs, "$1")), bare: false }, end };
  }
  return { token: { text: word ?? code ?? "", bare: true }, end };
}

function readLine(input: string, from: number) {
  const tokens: SieveToken[] = [];
  let position = from;
  while (!input.startsWith("\r\n", position)) {
    const next = readToken(input, position);
    if (!next) {
      return undefined;
    }
    tokens.push(next.token);
    position = next.end;
  }
  return { tokens, end: position + 2 };
}

// Undefined means the rest still has to come in.
export function parseSieveResponse(received: Buffer) {
  // One character per byte, because lengths are in bytes.
  const input = received.toString("latin1");
  const lines: SieveToken[][] = [];
  let line = readLine(input, 0);
  while (line) {
    const [first] = line.tokens;
    if (first?.bare && /^(OK|NO|BYE)$/i.test(first.text)) {
      const message = line.tokens.findLast(({ bare }) => !bare)?.text ?? "";
      const ok = first.text.toUpperCase() === "OK";
      return { response: { ok, message, lines }, used: line.end };
    }
    lines.push(line.tokens);
    line = readLine(input, line.end);
  }
  return undefined;
}
