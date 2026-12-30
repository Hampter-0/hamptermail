import type { InvitationAnswer } from "@hamptermail/shared";
import ICAL from "ical.js";
import type { CalendarEvent } from "./calendar-event.js";

// What the calendar of the organizer needs to recognise the meeting.
const KEPT = [
  "uid",
  "sequence",
  "recurrence-id",
  "organizer",
  "dtstart",
  "dtend",
  "duration",
  "summary",
];

export interface Attendee {
  name: string;
  address: string;
}

function copyOf(part: { jCal: unknown }) {
  return structuredClone(part.jCal) as unknown[];
}

export function buildAnswer(
  { calendar, event }: CalendarEvent,
  answer: InvitationAnswer,
  { name, address }: Attendee,
) {
  const reply = new ICAL.Component("vcalendar");
  reply.addPropertyWithValue("prodid", "-//Hamptermail//EN");
  reply.addPropertyWithValue("version", "2.0");
  reply.addPropertyWithValue("method", "REPLY");
  for (const zone of calendar.getAllSubcomponents("vtimezone")) {
    reply.addSubcomponent(new ICAL.Component(copyOf(zone)));
  }

  const answered = new ICAL.Component("vevent");
  for (const property of KEPT.map((one) => event.getFirstProperty(one))) {
    if (property) {
      answered.addProperty(new ICAL.Property(copyOf(property)));
    }
  }
  answered.addPropertyWithValue("dtstamp", ICAL.Time.fromJSDate(new Date(), true));
  const attendee = answered.addPropertyWithValue("attendee", `mailto:${address}`);
  attendee.setParameter("partstat", answer.toUpperCase());
  attendee.setParameter("cn", name || address);
  reply.addSubcomponent(answered);
  return reply.toString();
}
