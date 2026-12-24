import type { AutoReply } from "@hamptermail/shared";

function twoDigits(value: number) {
  return String(value).padStart(2, "0");
}

// The value of a date field, in your own time zone.
function dayValue(date: Date) {
  const month = twoDigits(date.getMonth() + 1);
  return `${String(date.getFullYear())}-${month}-${twoDigits(date.getDate())}`;
}

export function firstDayValue({ startsAt }: AutoReply) {
  if (!startsAt) {
    return "";
  }
  return dayValue(new Date(startsAt));
}

export function lastDayValue({ endsAt }: AutoReply) {
  if (!endsAt) {
    return "";
  }
  // It ends at midnight, which is already the next day.
  return dayValue(new Date(new Date(endsAt).getTime() - 1));
}

function midnight(day: string, daysLater: number) {
  if (!day) {
    return null;
  }
  const date = new Date(`${day}T00:00:00`);
  date.setDate(date.getDate() + daysLater);
  return date.toISOString();
}

export function periodOf(firstDay: string, lastDay: string) {
  return { startsAt: midnight(firstDay, 0), endsAt: midnight(lastDay, 1) };
}

export function replyStatus({ enabled, startsAt, endsAt }: AutoReply, now: Date) {
  if (!enabled) {
    return "Off";
  }
  if (endsAt && new Date(endsAt) <= now) {
    return "Ended";
  }
  if (startsAt && new Date(startsAt) > now) {
    return "Planned";
  }
  return "On";
}
