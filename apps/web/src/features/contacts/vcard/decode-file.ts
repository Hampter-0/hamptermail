const TAB = 9;
const LINE_FEED = 10;
const CARRIAGE_RETURN = 13;
const SPACE = 32;

// Long lines are cut in pieces, sometimes right through a letter. So they're glued together before
// the bytes become text.
function unfold(bytes: Uint8Array) {
  function isCut(lineFeed: number) {
    const next = bytes[lineFeed + 1];
    return bytes[lineFeed] === LINE_FEED && (next === SPACE || next === TAB);
  }

  return bytes.filter((byte, index) => {
    if (byte === CARRIAGE_RETURN) {
      return !isCut(index + 1);
    }
    // The line feed itself, and the space after it.
    return !isCut(index) && !isCut(index - 1);
  });
}

export function decodeFile(file: ArrayBuffer) {
  const bytes = unfold(new Uint8Array(file));
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    // Older programs on Windows.
    return new TextDecoder("windows-1252").decode(bytes);
  }
}
