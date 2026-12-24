import type { MessageSummary } from "@hamptermail/shared";

// The newest mail we know of.
export interface LastMail {
  uid: number;
  date: string;
}

type Mail = Pick<MessageSummary, "uid" | "date" | "seen">;

export function lastMailOf(messages: Mail[], previous: LastMail = { uid: 0, date: "" }): LastMail {
  return messages.reduce(
    (last, { uid, date }) => ({
      uid: Math.max(last.uid, uid),
      date: [last.date, date].sort().at(-1) ?? date,
    }),
    previous,
  );
}

// Old mail that someone moves back to the inbox gets a new number too, but keeps its date.
export function newSince<T extends Mail>(messages: T[], last: LastMail) {
  return messages.filter(({ uid, date, seen }) => !seen && uid > last.uid && date >= last.date);
}
