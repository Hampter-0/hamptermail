import { describe, expect, it } from "vitest";
import { firstDayValue, lastDayValue, periodOf, replyStatus } from "./reply-period.js";

const base = { enabled: true, subject: "", message: "Away", addresses: [], days: 7 };

describe("out of office period", () => {
  it("includes the whole last day", () => {
    const reply = { ...base, ...periodOf("2026-12-24", "2026-12-31") };
    expect(firstDayValue(reply)).toBe("2026-12-24");
    expect(lastDayValue(reply)).toBe("2026-12-31");
    expect(replyStatus(reply, new Date(2026, 11, 23, 23, 59))).toBe("Planned");
    expect(replyStatus(reply, new Date(2026, 11, 31, 23, 59))).toBe("On");
    expect(replyStatus(reply, new Date(2027, 0, 1))).toBe("Ended");
  });

  it("can go on until you turn it off", () => {
    const reply = { ...base, ...periodOf("", "") };
    expect([firstDayValue(reply), lastDayValue(reply)]).toEqual(["", ""]);
    expect(replyStatus(reply, new Date())).toBe("On");
    expect(replyStatus({ ...reply, enabled: false }, new Date())).toBe("Off");
  });
});
