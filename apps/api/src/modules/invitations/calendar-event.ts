import ICAL from "ical.js";

export interface CalendarEvent {
  method: string;
  calendar: ICAL.Component;
  event: ICAL.Component;
}

// The value as it was written. Anything smarter in ical.js does calculations, and a strange file
// can keep those busy forever.
export function rawValue(component: ICAL.Component, name: string): unknown {
  const property = component.getFirstProperty(name);
  return property && (property.jCal as unknown[])[3];
}

export function textOf(component: ICAL.Component, name: string) {
  const value = rawValue(component, name);
  if (typeof value !== "string") {
    return "";
  }
  return value.trim();
}

export function parameterOf(component: ICAL.Component, name: string, parameter: string) {
  const value = component.getFirstProperty(name)?.getParameter(parameter);
  if (typeof value !== "string") {
    return "";
  }
  return value;
}

export function findEvent(source: string): CalendarEvent | undefined {
  try {
    const calendar = new ICAL.Component(ICAL.parse(source) as unknown[]);
    const events = calendar.getAllSubcomponents("vevent");
    // The others are exceptions to a meeting that repeats.
    const event = events.find((one) => !one.hasProperty("recurrence-id")) ?? events[0];
    return event && { method: textOf(calendar, "method").toUpperCase(), calendar, event };
  } catch {
    // Not a calendar after all. The message itself is still fine.
    return undefined;
  }
}
