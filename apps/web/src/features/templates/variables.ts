import type { MyMailbox, SessionUser } from "@hamptermail/shared";
import { escapeHtml } from "../../lib/html.js";

export interface Writer {
  user: Pick<SessionUser, "name" | "email">;
  mailbox: Pick<MyMailbox, "displayName" | "address">;
}

const VARIABLES = new Map<string, (writer: Writer) => string>([
  ["user.name", ({ user }) => user.name],
  ["user.email", ({ user }) => user.email],
  ["mailbox.name", ({ mailbox }) => mailbox.displayName],
  ["mailbox.address", ({ mailbox }) => mailbox.address],
]);

export const variableNames = [...VARIABLES.keys()].map((name) => `{{${name}}}`);

// Leaves unknown ones as they are, so you notice the typo.
export function fillVariables(html: string, writer: Writer) {
  return html.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (original, name: string) => {
    const value = VARIABLES.get(name)?.(writer);
    if (value === undefined) {
      return original;
    }
    return escapeHtml(value);
  });
}
