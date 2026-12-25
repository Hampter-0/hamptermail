import type { MessageSummary } from "@hamptermail/shared";

// The newest mail we know of. Works the same as new-mail.ts in the web app.
export interface LastMail {
  uid: number;
  date: string;
}

type Mail = Pick<MessageSummary, "uid" | "date" | "seen">;

export function lastMailOf(messages: Mail[], previous: LastMail = { uid: 0, date: "" }): LastMail {
  const uids = messages.map(({ uid }) => uid);
  const dates = messages.map(({ date }) => date);
  return {
    uid: Math.max(previous.uid, ...uids),
    date: [previous.date, ...dates].sort().at(-1) ?? "",
  };
}

// Old mail that someone moves back to the inbox gets a new number too, but keeps its date.
export function hasNewMail(messages: Mail[], last: LastMail) {
  return messages.some(({ uid, date, seen }) => !seen && uid > last.uid && date >= last.date);
}
