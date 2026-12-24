// docker-mailserver keeps one account per line: address|{SCHEME}hash|extra settings.
function addressOf(line: string) {
  const [address = ""] = line.split("|");
  return address.trim();
}

function isAccount(line: string) {
  return line.includes("|") && !line.trimStart().startsWith("#");
}

export function readAddresses(text: string) {
  return text.split("\n").filter(isAccount).map(addressOf);
}

export function addAccount(text: string, address: string, hash: string) {
  const line = `${address}|${hash}\n`;
  if (text === "" || text.endsWith("\n")) {
    return text + line;
  }
  return `${text}\n${line}`;
}

export function replaceHash(text: string, address: string, hash: string) {
  const lines = text.split("\n").map((line) => {
    if (!isAccount(line) || addressOf(line) !== address) {
      return line;
    }
    const [, , ...settings] = line.split("|");
    return [address, hash, ...settings].join("|");
  });
  return lines.join("\n");
}

export function removeAccount(text: string, address: string) {
  const lines = text.split("\n");
  return lines.filter((line) => !isAccount(line) || addressOf(line) !== address).join("\n");
}

// Aliases look like: alias@example.com one@example.com,two@example.com
export function readAliases(text: string) {
  return text
    .split("\n")
    .filter((line) => line.trim() !== "" && !line.trimStart().startsWith("#"))
    .map((line) => {
      const [alias = "", ...targets] = line.trim().split(/[\s,]+/);
      return { alias, targets };
    });
}
