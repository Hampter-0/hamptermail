import { ORIGINAL_HEADER } from "../mail/thread-headers.js";

const HIDDEN = new Set([ORIGINAL_HEADER, "date"]);

function nameOf(header: string) {
  return header.slice(0, header.indexOf(":")).toLowerCase();
}

// A saved draft is a complete message already. It only needs the time it really left, and nobody
// should see who else got it. Works on bytes, so the text and the files stay exactly the same.
export function draftToSend(raw: Buffer, date: Date) {
  const end = raw.indexOf("\r\n\r\n");
  // A long header continues on lines that start with a space.
  const headers = raw
    .subarray(0, end)
    .toString("latin1")
    .split(/\r\n(?![ \t])/);
  const body = raw.subarray(end);
  const kept = headers.filter((header) => !HIDDEN.has(nameOf(header)));
  const dated = [`Date: ${date.toUTCString().replace("GMT", "+0000")}`, ...kept];

  function withHeaders(lines: string[]) {
    return Buffer.concat([Buffer.from(lines.join("\r\n"), "latin1"), body]);
  }
  return {
    delivery: withHeaders(dated.filter((header) => nameOf(header) !== "bcc")),
    // You want to see yourself who was in bcc.
    copy: withHeaders(dated),
  };
}
