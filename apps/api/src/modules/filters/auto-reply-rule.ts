import type { AutoReply } from "@hamptermail/shared";
import { sieveList, sieveString } from "./sieve-string.js";

function dateTest(comparison: "ge" | "lt", moment: string) {
  // Compared as text, so without the time zone at the end: "+00:00" isn't "Z".
  const utc = new Date(moment).toISOString().slice(0, "2026-12-24T12:00:00".length);
  return `currentdate :zone "+0000" :value "${comparison}" "iso8601" ${sieveString(utc)}`;
}

export function autoReplyRule({ startsAt, endsAt, subject, message, addresses, days }: AutoReply) {
  // Answering spam only tells the sender that the address works.
  const tests = ['not header :contains "X-Spam-Flag" "YES"', 'not header :contains "X-Spam" "Yes"'];
  if (startsAt) {
    tests.push(dateTest("ge", startsAt));
  }
  if (endsAt) {
    tests.push(dateTest("lt", endsAt));
  }

  const options = [`:days ${String(days)}`];
  if (subject) {
    options.push(`:subject ${sieveString(subject)}`);
  }
  if (addresses.length > 0) {
    options.push(`:addresses ${sieveList(addresses)}`);
  }
  const text = sieveString(message.replace(/\r?\n/g, "\r\n"));
  return `# Out of office\nif allof (${tests.join(",\n  ")}) {\n  vacation ${options.join(" ")} ${text};\n}`;
}
