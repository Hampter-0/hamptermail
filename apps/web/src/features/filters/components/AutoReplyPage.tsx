import { Badge, type BadgeTone } from "../../../components/ui/Badge.js";
import { SettingsSection } from "../../../components/ui/SettingsSection.js";
import { replyStatus } from "../reply-period.js";
import { AutoReplyForm } from "./AutoReplyForm.js";
import type { FilterPageProps } from "./MailboxFilters.js";

const tones: Record<ReturnType<typeof replyStatus>, BadgeTone> = {
  On: "success",
  Planned: "accent",
  Ended: "neutral",
  Off: "neutral",
};

export function AutoReplyPage({ mailbox, current: { autoReply }, save }: FilterPageProps) {
  const status = replyStatus(autoReply, new Date());
  return (
    <SettingsSection
      title="Out of office"
      description={`An automatic answer to everyone who writes to ${mailbox.address}.`}
      action={<Badge tone={tones[status]}>{status}</Badge>}
    >
      <AutoReplyForm autoReply={autoReply} onSave={(input) => save({ autoReply: input })} />
    </SettingsSection>
  );
}
