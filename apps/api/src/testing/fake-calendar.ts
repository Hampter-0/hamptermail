export const OUTLOOK_ZONE = [
  "BEGIN:VTIMEZONE",
  "TZID:W. Europe Standard Time",
  "BEGIN:STANDARD",
  "DTSTART:16010101T030000",
  "TZOFFSETFROM:+0200",
  "TZOFFSETTO:+0100",
  "RRULE:FREQ=YEARLY;INTERVAL=1;BYDAY=-1SU;BYMONTH=10",
  "END:STANDARD",
  "BEGIN:DAYLIGHT",
  "DTSTART:16010101T020000",
  "TZOFFSETFROM:+0100",
  "TZOFFSETTO:+0200",
  "RRULE:FREQ=YEARLY;INTERVAL=1;BYDAY=-1SU;BYMONTH=3",
  "END:DAYLIGHT",
  "END:VTIMEZONE",
];

// An invitation the way other mail apps write it.
export function calendar(event: string[], method = "REQUEST", zone: string[] = []) {
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:test",
    `METHOD:${method}`,
    ...zone,
    "BEGIN:VEVENT",
    "UID:meeting-1@example.org",
    "SEQUENCE:2",
    "SUMMARY:Lunch\\, with cake",
    "ORGANIZER;CN=Ada Vos:MAILTO:ada@example.org",
    "ATTENDEE;CN=Someone else:mailto:else@example.org",
    ...event,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}
