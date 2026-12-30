import type { Invitation } from "@hamptermail/shared";

type EventTime = Pick<Invitation, "start" | "end" | "allDay">;

const DAY: Intl.DateTimeFormatOptions = {
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric",
};
const DAY_AND_TIME: Intl.DateTimeFormatOptions = { ...DAY, hour: "2-digit", minute: "2-digit" };

// With only a date a browser thinks of midnight in London, which can be the day before.
function toDate(value: string, allDay: boolean) {
  if (allDay) {
    return new Date(`${value}T00:00:00`);
  }
  return new Date(value);
}

// In your own time zone.
export function formatEventTime({ start, end, allDay }: EventTime) {
  let options = DAY_AND_TIME;
  if (allDay) {
    options = DAY;
  }
  const format = new Intl.DateTimeFormat(undefined, options);
  const from = toDate(start, allDay);
  const until = toDate(end ?? start, allDay);
  if (until <= from) {
    return format.format(from);
  }
  return format.formatRange(from, until);
}

export function isOver({ start, end, allDay }: EventTime, now = new Date()) {
  const last = toDate(end ?? start, allDay);
  if (allDay) {
    last.setDate(last.getDate() + 1);
  }
  return last < now;
}
