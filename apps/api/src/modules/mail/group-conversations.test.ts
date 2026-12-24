import { describe, expect, it } from "vitest";
import { groupByFirst } from "./group-conversations.js";
import { numbersIn } from "./imap-command.js";

describe("conversations", () => {
  it("puts them where their newest message is", () => {
    const first = new Map([
      [3, 3],
      [5, 3],
      [8, 3],
      [6, 6],
    ]);
    expect(groupByFirst([8, 7, 6, 5, 3], first)).toEqual([
      { id: 3, uids: [8, 5, 3] },
      { id: 7, uids: [7] },
      { id: 6, uids: [6] },
    ]);
  });

  it("reads answers to answers", () => {
    const answer = [{ value: "1" }, [{ value: "2" }, { value: "4" }], [{ value: "3" }]];
    expect(numbersIn(answer)).toEqual([1, 2, 4, 3]);
  });
});
