import {
  EMAIL_ADDRESS,
  type Invitation,
  type InvitationAnswer,
  type MailAddress,
} from "@hamptermail/shared";
import type ICAL from "ical.js";
import { findEvent, parameterOf, textOf } from "./calendar-event.js";
import { eventTimes } from "./event-times.js";

// The calendar in a message, still the way the sender wrote it.
export interface StoredInvitation {
  source: string;
  part: string;
  answer: InvitationAnswer | null;
}

const MAX_TEXT = 500;
const KINDS: Record<string, Invitation["kind"]> = { REQUEST: "request", CANCEL: "cancelled" };

function organizerOf(event: ICAL.Component): MailAddress | null {
  const address = textOf(event, "organizer").replace(/^mailto:/i, "");
  if (!EMAIL_ADDRESS.test(address)) {
    return null;
  }
  return { name: parameterOf(event, "organizer", "cn").slice(0, 200), address };
}

function isSame(one: string, other: string) {
  return one.toLowerCase() === other.toLowerCase();
}

// Null for anything that isn't an invitation. That stays a normal attachment.
export function readInvitation(
  { source, part, answer }: StoredInvitation,
  mailboxAddress: string,
): Invitation | null {
  const found = findEvent(source);
  const kind = found && KINDS[found.method];
  if (!kind) {
    return null;
  }
  const { event } = found;
  const organizer = organizerOf(event);
  const isMine = organizer !== null && isSame(organizer.address, mailboxAddress);
  try {
    return {
      kind,
      title: textOf(event, "summary").slice(0, MAX_TEXT),
      ...eventTimes(found),
      repeats: event.hasProperty("rrule"),
      location: textOf(event, "location").slice(0, MAX_TEXT),
      organizer,
      canAnswer: kind === "request" && organizer !== null && !isMine && textOf(event, "uid") !== "",
      answer,
      part,
    };
  } catch {
    // Times that make no sense.
    return null;
  }
}
