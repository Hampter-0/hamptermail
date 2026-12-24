function toBytes(text: string) {
  const bytes: number[] = [];
  for (const [piece] of text.matchAll(/=[\dA-F]{2}|[^=]+|=/gi)) {
    if (/^=../.test(piece)) {
      bytes.push(Number.parseInt(piece.slice(1), 16));
    } else {
      bytes.push(...new TextEncoder().encode(piece));
    }
  }
  return new Uint8Array(bytes);
}

export function decodeQuotedPrintable(text: string, charset = "utf-8") {
  const bytes = toBytes(text);
  try {
    return new TextDecoder(charset).decode(bytes);
  } catch {
    // A charset nobody knows.
    return new TextDecoder().decode(bytes);
  }
}
