import type ICAL from "ical.js";
import { rawValue, textOf } from "./calendar-event.js";

// Times here are milliseconds as if the clock on the wall was UTC.
const DAY_MS = 24 * 60 * 60_000;
const WEEKDAYS = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];

function toMs(offset: string) {
  const match = /([+-])(\d\d):?(\d\d)/.exec(offset);
  if (!match) {
    return 0;
  }
  const size = (Number(match[2]) * 60 + Number(match[3])) * 60_000;
  if (match[1] === "-") {
    return -size;
  }
  return size;
}

export function wallClock(value: string) {
  return Date.parse(`${value.replace(/Z$/, "")}Z`);
}

// For names every computer knows, such as Europe/Amsterdam.
function knownOffset(zone: string, wall: number) {
  try {
    const format = new Intl.DateTimeFormat("en", { timeZone: zone, timeZoneName: "longOffset" });
    const offsetAt = (moment: number) =>
      toMs(format.formatToParts(moment).find(({ type }) => type === "timeZoneName")?.value ?? "");
    return offsetAt(wall - offsetAt(wall));
  } catch {
    return undefined;
  }
}

// "-1SU" is the last Sunday of the month, "2MO" the second Monday.
function dayInMonth(year: number, month: number, rule: string) {
  const match = /^([+-]?\d)(SU|MO|TU|WE|TH|FR|SA)$/.exec(rule);
  if (!match) {
    return undefined;
  }
  const count = Number(match[1]);
  const weekday = WEEKDAYS.indexOf(match[2] ?? "");
  if (count > 0) {
    const first = Date.UTC(year, month - 1, 1);
    const wait = (weekday - new Date(first).getUTCDay() + 7) % 7;
    return first + (wait + (count - 1) * 7) * DAY_MS;
  }
  const last = Date.UTC(year, month, 0);
  const back = (new Date(last).getUTCDay() - weekday + 7) % 7;
  return last - (back + (-count - 1) * 7) * DAY_MS;
}

// When summer or winter time last began.
function lastStart(period: ICAL.Component, wall: number) {
  const first = wallClock(textOf(period, "dtstart"));
  const rule = rawValue(period, "rrule") as { bymonth?: unknown; byday?: unknown } | undefined;
  if (!rule || first > wall) {
    return first;
  }
  const timeOfDay = ((first % DAY_MS) + DAY_MS) % DAY_MS;
  const year = new Date(wall).getUTCFullYear();
  for (const one of [year, year - 1]) {
    const day = dayInMonth(one, Number(rule.bymonth), String(rule.byday));
    if (day !== undefined && day + timeOfDay <= wall) {
      return day + timeOfDay;
    }
  }
  return first;
}

// Outlook has names of its own, and puts the rules in the file.
function describedOffset(calendar: ICAL.Component, zone: string, wall: number) {
  const description = calendar
    .getAllSubcomponents("vtimezone")
    .find((one) => textOf(one, "tzid") === zone);
  const periods = description?.getAllSubcomponents() ?? [];
  const current = periods
    .map((period) => ({ start: lastStart(period, wall), offset: textOf(period, "tzoffsetto") }))
    .filter(({ start }) => start <= wall)
    .sort((a, b) => b.start - a.start)[0];
  return current && toMs(current.offset);
}

export function zoneOffset(calendar: ICAL.Component, zone: string, wall: number) {
  return knownOffset(zone, wall) ?? describedOffset(calendar, zone, wall);
}
