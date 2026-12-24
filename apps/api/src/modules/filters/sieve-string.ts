export function sieveString(text: string) {
  return `"${text.replace(/["\\]/g, "\\$&")}"`;
}

export function sieveList(texts: string[]) {
  return `[${texts.map(sieveString).join(", ")}]`;
}
