import type { ScheduleProblem } from "@hamptermail/shared";
import MailComposer from "nodemailer/lib/mail-composer";
import type { MailAccount } from "../mail/imap-pool.js";

const REASONS: Record<ScheduleProblem, string> = {
  REFUSED: "The mail server refused it.",
  WRONG_PASSWORD:
    "The mail server refused the saved password of this mailbox. An admin can enter it again.",
  UNREACHABLE: "The mail server couldn't be reached for a whole day.",
  NOT_ALLOWED: "The person who scheduled it may no longer send from this mailbox.",
  UNKNOWN: "Hamptermail stopped halfway, so look in Sent before you send it again.",
};

// A message in your inbox, because you're probably doing something else at that moment.
export function problemNote(
  { credentials }: MailAccount,
  subject: string,
  problem: ScheduleProblem,
): Promise<Buffer> {
  const title = subject || "(no subject)";
  return new MailComposer({
    from: { name: "Hamptermail", address: credentials.address },
    to: credentials.address,
    subject: `Not sent: ${title}`,
    text: `Your message "${title}" was planned for now, but it wasn't sent.\n\n${REASONS[problem]}\n\nIt's still in your drafts.`,
  })
    .compile()
    .build();
}
