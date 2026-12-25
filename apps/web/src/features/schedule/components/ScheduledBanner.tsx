import type { ScheduledMessage, ScheduleProblem } from "@hamptermail/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Clock } from "lucide-react";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { mailKeys } from "../../mail/hooks/mail-keys.js";
import { cancelSchedule } from "../schedule.api.js";
import { formatSendTime } from "../send-times.js";

const PROBLEMS: Record<ScheduleProblem, string> = {
  REFUSED: "the mail server refused it",
  WRONG_PASSWORD: "the mail server refused the saved password of this mailbox",
  UNREACHABLE: "the mail server couldn't be reached for a whole day",
  NOT_ALLOWED: "the person who planned it may no longer send from this mailbox",
  UNKNOWN: "Hamptermail stopped halfway. Look in Sent before you send it again",
};

interface ScheduledBannerProps {
  mailboxId: string;
  scheduled: ScheduledMessage;
  canSend: boolean;
}

export function ScheduledBanner({ mailboxId, scheduled, canSend }: ScheduledBannerProps) {
  const client = useQueryClient();
  const { draftUid, sendAt, problem } = scheduled;
  const cancel = useMutation({
    mutationFn: () => cancelSchedule(mailboxId, draftUid),
    onSettled: () => client.invalidateQueries({ queryKey: mailKeys.scheduled(mailboxId) }),
  });

  if (problem) {
    return (
      <Alert>
        This should have gone out {formatSendTime(sendAt)}, but {PROBLEMS[problem]}.
      </Alert>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-panel py-1.5 pr-1.5 pl-3 text-sm">
      <Clock className="size-4 text-accent-soft" />
      Goes out {formatSendTime(sendAt)}
      {canSend && (
        <Button
          variant="ghost"
          size="sm"
          className="ml-auto"
          disabled={cancel.isPending}
          onClick={() => {
            cancel.mutate();
          }}
        >
          Don&apos;t send
        </Button>
      )}
      {cancel.isError && <span className="text-danger">That didn&apos;t work. Try again.</span>}
    </div>
  );
}
