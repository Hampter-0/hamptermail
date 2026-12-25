import type { MailAddress, SenderWarning } from "@hamptermail/shared";

// Where the mail server writes down what it thinks of the sender. Some write SPF on its own line.
const CHECKS = "authentication-results";
const SPF = "received-spf";
export const checkHeaders = [CHECKS, SPF];

const ADDRESS_IN_NAME = /[^\s@<>"'()]+@([^\s@<>"'(),;]+\.[a-z]{2,})/i;

function valuesOf(headers: string, name: string) {
  // A long header continues on lines that start with a space, and remarks between brackets can
  // say anything.
  const lines = headers.replace(/\r?\n[ \t]+/g, " ").split(/\r?\n/);
  return lines
    .filter((line) => line.toLowerCase().startsWith(`${name}:`))
    .map((line) => line.slice(name.length + 1).replace(/\([^()]*\)/g, " "))
    .map((value) => value.trim().toLowerCase());
}

function checksOf(headers: string) {
  const values = valuesOf(headers, CHECKS).map((value) => value.split(/\s*;\s*/));
  // Our own server puts its answer on top. Anything below can come from the sender.
  const server = values[0]?.[0];
  return values.filter(([name]) => name === server).flatMap(([, ...checks]) => checks);
}

function resultOf(checks: string[], method: string) {
  const results = checks.flatMap((check) => {
    const [name, result = ""] = check.split(/\s+/)[0]?.split("=") ?? [];
    if (name !== method) {
      return [];
    }
    return [result];
  });
  // Mail can have several signatures, and one good one is enough.
  if (results.includes("pass")) {
    return "pass";
  }
  return results[0];
}

function failedChecks(headers: string) {
  const checks = checksOf(headers);
  const dmarc = resultOf(checks, "dmarc");
  if (dmarc === "fail" || dmarc === "pass") {
    return dmarc === "fail";
  }
  // The domain doesn't say what to do with fakes. Forwarded mail often fails only the first.
  const spf = resultOf(checks, "spf") ?? valuesOf(headers, SPF)[0]?.split(/\s/)[0];
  return spf === "fail" && resultOf(checks, "dkim") !== "pass";
}

function domainOf(address: string) {
  return address.split("@").at(-1)?.toLowerCase();
}

// Like "help@bank.example" <someone@elsewhere.example>. Most apps only show the name.
function hasMisleadingName({ name, address }: MailAddress) {
  const shown = ADDRESS_IN_NAME.exec(name)?.[1];
  return shown !== undefined && shown.toLowerCase() !== domainOf(address);
}

// Only bad news. A sender can write "everything is fine" themselves, so we never say that.
export function senderWarnings(from: MailAddress[], headers: string): SenderWarning[] {
  const warnings: SenderWarning[] = [];
  if (failedChecks(headers)) {
    warnings.push("FAILED_CHECKS");
  }
  if (from.some(hasMisleadingName)) {
    warnings.push("MISLEADING_NAME");
  }
  return warnings;
}
