import { invitationAnswerSchema, type InvitationAnswer } from "@hamptermail/shared";

// Kept on the message itself, so everyone who shares the mailbox sees that it's answered.
const FLAGS: Record<InvitationAnswer, string> = {
  accepted: "$InvitationAccepted",
  tentative: "$InvitationTentative",
  declined: "$InvitationDeclined",
};

export function answerFlags(answer: InvitationAnswer) {
  const others = invitationAnswerSchema.options.filter((one) => one !== answer);
  return { add: FLAGS[answer], remove: others.map((one) => FLAGS[one]) };
}

export function answerFrom(flags: Set<string> | undefined): InvitationAnswer | null {
  const lower = new Set([...(flags ?? [])].map((flag) => flag.toLowerCase()));
  return invitationAnswerSchema.options.find((one) => lower.has(FLAGS[one].toLowerCase())) ?? null;
}
