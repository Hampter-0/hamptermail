import type { Invitation, InvitationAnswer, Message } from "@hamptermail/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, CircleHelp, X, type LucideIcon } from "lucide-react";
import { Button } from "../../../components/ui/Button.js";
import type { ButtonVariant } from "../../../components/ui/button-classes.js";
import { sendProblemText } from "../../compose/problem-text.js";
import { nameOf } from "../../mail/format.js";
import { mailKeys } from "../../mail/hooks/mail-keys.js";
import type { MessageLocation } from "../../mail/mail.api.js";
import { answerInvitation } from "../invitations.api.js";

const ANSWERS: { answer: InvitationAnswer; label: string; icon: LucideIcon }[] = [
  { answer: "accepted", label: "Accept", icon: Check },
  { answer: "tentative", label: "Maybe", icon: CircleHelp },
  { answer: "declined", label: "Decline", icon: X },
];

const ANSWERED: Record<InvitationAnswer, string> = {
  accepted: "accepted this",
  tentative: "answered maybe",
  declined: "declined this",
};

interface AnswerButtonsProps {
  location: MessageLocation;
  invitation: Invitation;
}

export function AnswerButtons({ location, invitation }: AnswerButtonsProps) {
  const client = useQueryClient();
  const { answer: given, organizer } = invitation;
  const send = useMutation({
    mutationFn: (answer: InvitationAnswer) => answerInvitation(location, answer),
    onSuccess: (_result, answer) => {
      client.setQueryData<Message>(
        mailKeys.message(location),
        (message) => message && { ...message, invitation: { ...invitation, answer } },
      );
    },
  });

  function variantOf(answer: InvitationAnswer): ButtonVariant {
    if (answer === given) {
      return "primary";
    }
    return "secondary";
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {ANSWERS.map(({ answer, label, icon: Icon }) => (
          <Button
            key={answer}
            size="sm"
            variant={variantOf(answer)}
            aria-pressed={answer === given}
            disabled={send.isPending || answer === given}
            className="disabled:aria-pressed:opacity-100"
            onClick={() => {
              send.mutate(answer);
            }}
          >
            <Icon /> {label}
          </Button>
        ))}
      </div>
      <p role="status" className="text-text-muted">
        {given && `This mailbox ${ANSWERED[given]}. You can still change it.`}
        {!given && organizer && `Your answer goes to ${nameOf(organizer)}.`}
      </p>
      {send.isError && (
        <p role="alert" className="text-danger">
          {sendProblemText(send.error)}
        </p>
      )}
    </div>
  );
}
