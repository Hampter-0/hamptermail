import { createHash } from "node:crypto";
import { filterSettingsSchema, type FilterSettings } from "@hamptermail/shared";
import { autoReplyRule } from "./auto-reply-rule.js";
import { filterRule } from "./filter-rule.js";
import { sieveList, sieveString } from "./sieve-string.js";

const SETTINGS_LINE = "# hamptermail: ";
const SETTINGS = /^# hamptermail: ([0-9a-f]{16}) ([^\r\n]*)([^]*)/m;

export const noSettings: FilterSettings = {
  filters: [],
  autoReply: {
    enabled: false,
    subject: "",
    message: "",
    addresses: [],
    days: 7,
    startsAt: null,
    endsAt: null,
  },
  otherScript: null,
};

const extensions = [
  { name: "body", usedIn: /\bbody :text/ },
  { name: "copy", usedIn: /:copy/ },
  { name: "date", usedIn: /\bcurrentdate / },
  { name: "fileinto", usedIn: /\bfileinto / },
  { name: "imap4flags", usedIn: /\baddflag / },
  { name: "include", usedIn: /\binclude / },
  { name: "relational", usedIn: /:value / },
  { name: "vacation", usedIn: /\bvacation / },
];

// Shows whether another app changed the rules but left our settings line alone.
function checksum(settings: string, rules: string) {
  return createHash("sha256").update(`${settings}\n${rules.trim()}`).digest("hex").slice(0, 16);
}

// The settings go along as a comment, so we never have to understand the script itself.
export function writeScript(settings: FilterSettings) {
  const { filters, autoReply, otherScript } = settings;
  const parts = filters.filter(({ enabled }) => enabled).map(filterRule);
  if (autoReply.enabled) {
    // Before the filters, or one that stops would also stop the answer.
    parts.unshift(autoReplyRule(autoReply));
  }
  if (otherScript?.enabled) {
    parts.push(`include :personal :optional ${sieveString(otherScript.name)};`);
  }

  const script = parts.join("\n\n");
  const used = extensions.filter(({ usedIn }) => usedIn.test(script)).map(({ name }) => name);
  const lines = [script];
  if (used.length > 0) {
    lines.unshift(`require ${sieveList(used)};`, "");
  }
  const rules = lines.join("\n").replace(/\r?\n/g, "\r\n").trim();
  const line = JSON.stringify(settings);
  const header = [
    "# Made by Hamptermail. Changes made by hand get lost.",
    `${SETTINGS_LINE}${checksum(line, rules)} ${line}`,
  ];
  return `${[...header, rules].join("\r\n").trim()}\r\n`;
}

// Undefined when another app changed it.
export function readSettings(script: string): FilterSettings | undefined {
  const [, found, line = "", rules = ""] = SETTINGS.exec(script) ?? [];
  if (!found || found !== checksum(line, rules)) {
    return undefined;
  }
  return filterSettingsSchema.safeParse(JSON.parse(line)).data;
}
