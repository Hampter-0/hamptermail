import { filterSettingsSchema, type FilterSettings } from "@hamptermail/shared";
import { autoReplyRule } from "./auto-reply-rule.js";
import { filterRule } from "./filter-rule.js";
import { sieveList, sieveString } from "./sieve-string.js";

const SETTINGS_LINE = "# hamptermail: ";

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

// The settings go along as a comment, so we never have to understand the script itself.
export function writeScript(settings: FilterSettings) {
  const { filters, autoReply, otherScript } = settings;
  const rules = filters.filter(({ enabled }) => enabled).map(filterRule);
  if (autoReply.enabled) {
    // Before the filters, or one that stops would also stop the answer.
    rules.unshift(autoReplyRule(autoReply));
  }
  if (otherScript?.enabled) {
    rules.push(`include :personal :optional ${sieveString(otherScript.name)};`);
  }

  const script = rules.join("\n\n");
  const used = extensions.filter(({ usedIn }) => usedIn.test(script)).map(({ name }) => name);
  const lines = [
    "# Made by Hamptermail. Changes made by hand get lost.",
    `${SETTINGS_LINE}${JSON.stringify(settings)}`,
  ];
  if (used.length > 0) {
    lines.push(`require ${sieveList(used)};`);
  }
  return `${[...lines, "", script].join("\n").trim()}\n`.replace(/\r?\n/g, "\r\n");
}

// Undefined when another app rewrote it.
export function readSettings(script: string): FilterSettings | undefined {
  const line = script.split(/\r?\n/).find((text) => text.startsWith(SETTINGS_LINE));
  if (!line) {
    return undefined;
  }
  try {
    return filterSettingsSchema.safeParse(JSON.parse(line.slice(SETTINGS_LINE.length))).data;
  } catch {
    return undefined;
  }
}
