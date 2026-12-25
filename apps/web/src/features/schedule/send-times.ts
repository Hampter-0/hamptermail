export interface SendTime {
  label: string;
  time: Date;
}

const MORNING = 8;
const EVENING = 18;
const MONDAY = 1;

function at(day: Date, daysLater: number, hour: number) {
  return new Date(day.getFullYear(), day.getMonth(), day.getDate() + daysLater, hour);
}

// The moments people pick most, in your own time zone.
export function sendTimes(now: Date): SendTime[] {
  const times: SendTime[] = [];
  // Not when it's almost evening already.
  if (now.getHours() < EVENING - 1) {
    times.push({ label: "This evening", time: at(now, 0, EVENING) });
  }
  times.push({ label: "Tomorrow morning", time: at(now, 1, MORNING) });
  const daysToMonday = (MONDAY - now.getDay() + 7) % 7 || 7;
  if (daysToMonday > 1) {
    times.push({ label: "Monday morning", time: at(now, daysToMonday, MORNING) });
  }
  return times;
}

// What a field for date and time wants to have, which has no time zone.
export function toFieldValue(time: Date) {
  const local = new Date(time.getTime() - time.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

export function formatSendTime(time: Date | string) {
  return new Date(time).toLocaleString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}
