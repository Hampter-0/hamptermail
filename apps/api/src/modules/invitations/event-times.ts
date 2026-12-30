import ICAL from "ical.js";
import { parameterOf, textOf, type CalendarEvent } from "./calendar-event.js";
import { wallClock, zoneOffset } from "./time-zone.js";

const DAY_MS = 24 * 60 * 60_000;
const DATE = /^\d{4}-\d\d-\d\d$/;

function dateOf(ms: number) {
  return new Date(ms).toISOString().slice(0, 10);
}

function moment(calendar: ICAL.Component, value: string, zone: string, wall: number) {
  if (value.endsWith("Z")) {
    return new Date(wall).toISOString();
  }
  const offset = zone && zoneOffset(calendar, zone, wall);
  if (typeof offset === "number") {
    return new Date(wall - offset).toISOString();
  }
  // No zone means the clock on the wall, wherever you are.
  return new Date(wall).toISOString().slice(0, 19);
}

function durationMs(event: ICAL.Component) {
  const duration = textOf(event, "duration");
  if (!duration) {
    return 0;
  }
  return ICAL.Duration.fromString(duration).toSeconds() * 1000;
}

function allDayTimes(event: ICAL.Component, start: string) {
  const first = Date.parse(start);
  let after = first + (durationMs(event) || DAY_MS);
  const end = textOf(event, "dtend");
  if (DATE.test(end)) {
    after = Date.parse(end);
  }
  // The file has the day after it, which looks wrong to people.
  return { start, end: dateOf(Math.max(first, after - DAY_MS)), allDay: true };
}

export function eventTimes({ calendar, event }: CalendarEvent) {
  const start = textOf(event, "dtstart");
  if (DATE.test(start)) {
    return allDayTimes(event, start);
  }
  const zone = parameterOf(event, "dtstart", "tzid");
  const wall = wallClock(start);
  const from = moment(calendar, start, zone, wall);
  const end = textOf(event, "dtend");
  if (end) {
    const endZone = parameterOf(event, "dtend", "tzid");
    return { start: from, end: moment(calendar, end, endZone, wallClock(end)), allDay: false };
  }
  const length = durationMs(event);
  if (length <= 0) {
    return { start: from, end: null, allDay: false };
  }
  return { start: from, end: moment(calendar, start, zone, wall + length), allDay: false };
}
