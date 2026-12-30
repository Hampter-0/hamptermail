import type { Invitation } from "@hamptermail/shared";
import { describe, expect, it } from "vitest";
import { calendar, OUTLOOK_ZONE } from "../../testing/fake-calendar.js";
import { answerFlags, answerFrom } from "./answer-flags.js";
import { readInvitation } from "./read-invitation.js";

function read(source: string) {
  return readInvitation({ source, part: "2", answer: null }, "support@example.com");
}

function times(...event: string[]) {
  const { start, end, allDay } = read(calendar(event, "REQUEST", OUTLOOK_ZONE)) ?? {};
  return [start, end, allDay];
}

describe("reading an invitation", () => {
  it("shows what the meeting is about", () => {
    const source = calendar([
      "DTSTART:20270105T090000Z",
      "DTEND:20270105T100000Z",
      "LOCATION:Room 2",
      "RRULE:FREQ=WEEKLY",
    ]);
    expect(read(source)).toEqual<Invitation>({
      kind: "request",
      title: "Lunch, with cake",
      start: "2027-01-05T09:00:00.000Z",
      end: "2027-01-05T10:00:00.000Z",
      allDay: false,
      repeats: true,
      location: "Room 2",
      organizer: { name: "Ada Vos", address: "ada@example.org" },
      canAnswer: true,
      answer: null,
      part: "2",
    });
  });

  it("understands zones, in summer and in winter", () => {
    const amsterdam = "DTSTART;TZID=Europe/Amsterdam";
    expect(times(`${amsterdam}:20270105T100000`)[0]).toBe("2027-01-05T09:00:00.000Z");
    expect(times(`${amsterdam}:20270705T100000`)[0]).toBe("2027-07-05T08:00:00.000Z");
    const outlook = "DTSTART;TZID=W. Europe Standard Time";
    expect(times(`${outlook}:20270105T100000`)[0]).toBe("2027-01-05T09:00:00.000Z");
    expect(times(`${outlook}:20270328T010000`)[0]).toBe("2027-03-28T00:00:00.000Z");
    expect(times(`${outlook}:20270328T040000`)[0]).toBe("2027-03-28T02:00:00.000Z");
    expect(times(`${outlook}:20271031T040000`)[0]).toBe("2027-10-31T03:00:00.000Z");
    expect(times("DTSTART;TZID=Nowhere:20270105T100000")[0]).toBe("2027-01-05T10:00:00");
    expect(times("DTSTART:20270105T100000")[0]).toBe("2027-01-05T10:00:00");
  });

  it("knows when it ends", () => {
    const start = "DTSTART:20270105T090000Z";
    expect(times(start, "DURATION:PT1H30M")[1]).toBe("2027-01-05T10:30:00.000Z");
    expect(times(start)[1]).toBeNull();
    const day = "DTSTART;VALUE=DATE:20270105";
    expect(times(day)).toEqual(["2027-01-05", "2027-01-05", true]);
    expect(times(day, "DTEND;VALUE=DATE:20270108")).toEqual(["2027-01-05", "2027-01-07", true]);
  });

  it("can't answer your own meeting, or one that's cancelled", () => {
    const start = ["DTSTART:20270105T090000Z"];
    const mine = calendar(start).replace("ada@example.org", "Support@example.com");
    expect(read(mine)?.canAnswer).toBe(false);
    expect(read(calendar(start, "CANCEL"))).toMatchObject({ kind: "cancelled", canAnswer: false });
    const nobody = calendar(start).replace("MAILTO:ada@example.org", "https://example.org");
    expect(read(nobody)).toMatchObject({ organizer: null, canAnswer: false });
  });

  it("leaves other files alone, and isn't kept busy by strange ones", () => {
    expect(read(calendar(["DTSTART:20270105T090000Z"], "PUBLISH"))).toBeNull();
    expect(read("not a calendar")).toBeNull();
    expect(read(calendar([]))).toBeNull();
    expect(read(calendar(["DTSTART:99999999T999999"]))).toBeNull();
    const began = Date.now();
    read(calendar(["DTSTART:20270105T090000Z", "DURATION:P99999999999999999W"]));
    const never = ["BEGIN:VTIMEZONE", "TZID:Odd", "BEGIN:STANDARD", "DTSTART:19700101T000000"];
    const often = ["TZOFFSETFROM:+0100", "TZOFFSETTO:+0200", "RRULE:FREQ=SECONDLY"];
    const zone = [...never, ...often, "END:STANDARD", "END:VTIMEZONE"];
    expect(read(calendar(["DTSTART;TZID=Odd:20270105T090000"], "REQUEST", zone))).not.toBeNull();
    expect(Date.now() - began).toBeLessThan(500);
  });

  it("remembers one answer", () => {
    const { add, remove } = answerFlags("declined");
    expect(answerFrom(new Set(["\\Seen", add.toLowerCase()]))).toBe("declined");
    expect(remove).toHaveLength(2);
    expect(answerFrom(new Set(["\\Seen"]))).toBeNull();
  });
});
