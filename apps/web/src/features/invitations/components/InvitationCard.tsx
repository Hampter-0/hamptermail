import type { Invitation } from "@hamptermail/shared";
import { CalendarDays, CalendarPlus, Clock, User } from "lucide-react";
import { buttonClasses } from "../../../components/ui/button-classes.js";
import { fullAddress } from "../../mail/format.js";
import { attachmentUrl, type MessageLocation } from "../../mail/mail.api.js";
import { formatEventTime, isOver } from "../event-time.js";
import { AnswerButtons } from "./AnswerButtons.js";
import { InvitationPlace } from "./InvitationPlace.js";

interface InvitationCardProps {
  location: MessageLocation;
  invitation: Invitation;
  canSend: boolean;
}

export function InvitationCard({ location, invitation, canSend }: InvitationCardProps) {
  const { kind, title, repeats, organizer, part } = invitation;
  const isCancelled = kind === "cancelled";
  // Of a meeting that repeats we only know the first time.
  const isPast = !repeats && isOver(invitation);

  return (
    <section
      aria-label="Invitation"
      className="space-y-4 rounded-lg border border-border bg-panel p-4 text-sm wrap-anywhere"
    >
      <div className="flex items-start gap-2.5">
        <CalendarDays className="mt-0.5 size-5 shrink-0 text-accent-soft" />
        <h3 className="text-base font-semibold">{title || "Invitation"}</h3>
      </div>
      {isCancelled && <p className="font-medium text-danger">This was cancelled.</p>}
      <div className="space-y-1.5">
        <p className="flex items-start gap-2">
          <Clock className="mt-0.5 size-4 shrink-0 text-text-muted" />
          <span>
            {formatEventTime(invitation)}
            {repeats && ", and it repeats"}
          </span>
        </p>
        <InvitationPlace location={invitation.location} />
        {organizer && (
          <p className="flex items-start gap-2">
            <User className="mt-0.5 size-4 shrink-0 text-text-muted" />
            <span>{fullAddress(organizer)}</span>
          </p>
        )}
      </div>
      {isPast && !isCancelled && <p className="text-text-muted">This is already over.</p>}
      {canSend && invitation.canAnswer && !isPast && (
        <AnswerButtons location={location} invitation={invitation} />
      )}
      {!isCancelled && !isPast && (
        <a
          href={attachmentUrl(location, part)}
          download="invite.ics"
          className={buttonClasses({ variant: "ghost", size: "sm" }, "-ml-3")}
        >
          <CalendarPlus /> Add to your calendar
        </a>
      )}
    </section>
  );
}
