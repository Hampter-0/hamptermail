import type { Message } from "@hamptermail/shared";
import { Forward, PenLine, Reply, ReplyAll } from "lucide-react";
import { Button } from "../../../components/ui/Button.js";
import { IconButton } from "../../../components/ui/IconButton.js";
import type { ComposeKind } from "../mail-search.js";

interface ReplyActionsProps {
  message: Message;
  isDraft: boolean;
  onCompose: (kind: ComposeKind) => void;
}

export function ReplyActions({ message, isDraft, onCompose }: ReplyActionsProps) {
  if (isDraft) {
    return (
      <Button
        size="sm"
        className="mr-1"
        onClick={() => {
          onCompose("draft");
        }}
      >
        <PenLine />
        Edit draft
      </Button>
    );
  }
  return (
    <>
      <IconButton
        label="Reply"
        icon={<Reply />}
        onClick={() => {
          onCompose("reply");
        }}
      />
      {message.to.length + message.cc.length > 1 && (
        <IconButton
          label="Reply to all"
          icon={<ReplyAll />}
          onClick={() => {
            onCompose("replyAll");
          }}
        />
      )}
      <IconButton
        label="Forward"
        icon={<Forward />}
        onClick={() => {
          onCompose("forward");
        }}
      />
    </>
  );
}
