import type { ListedMessage } from "@hamptermail/shared";
import { describe, expect, it } from "vitest";
import { groupMessages, summarize } from "./conversations.js";

function listed(uid: number, conversation: number, change: Partial<ListedMessage> = {}) {
  const flags = { seen: true, flagged: false, answered: false, hasAttachments: false };
  return { uid, conversation, subject: "", from: [], to: [], date: "", ...flags, ...change };
}

describe("conversations", () => {
  it("shows what is hidden in the older messages", () => {
    const [first, second] = groupMessages([
      listed(9, 2),
      listed(2, 2, { seen: false, flagged: true }),
      listed(5, 5),
    ]);
    expect(first?.older.map(({ uid }) => uid)).toEqual([2]);
    expect(first && summarize(first)).toMatchObject({ uid: 9, seen: false, flagged: true });
    expect(second && summarize(second)).toMatchObject({ uid: 5, seen: true, flagged: false });
  });
});
