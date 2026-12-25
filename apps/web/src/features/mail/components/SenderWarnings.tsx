import type { Message, SenderWarning } from "@hamptermail/shared";
import { ShieldAlert } from "lucide-react";

function warningText(warning: SenderWarning, address: string) {
  if (warning === "MISLEADING_NAME") {
    return `The name shows another address, but this came from ${address}.`;
  }
  return `Your mail server couldn't confirm that this really came from ${address}.`;
}

export function SenderWarnings({ message }: { message: Message }) {
  const { warnings, from } = message;
  const address = from[0]?.address ?? "this address";
  if (warnings.length === 0) {
    return null;
  }
  return (
    <div
      role="alert"
      className="flex gap-3 rounded-lg border border-danger/40 bg-danger/10 px-4 py-3 text-sm"
    >
      <ShieldAlert className="mt-0.5 size-4 shrink-0 text-danger" />
      <div className="min-w-0 space-y-1 wrap-anywhere">
        <p className="font-medium">Be careful, this could be a fake</p>
        {warnings.map((warning) => (
          <p key={warning}>{warningText(warning, address)}</p>
        ))}
        <p className="text-text-muted">
          Don&apos;t open links or attachments, and don&apos;t share passwords, unless you know
          it&apos;s real.
        </p>
      </div>
    </div>
  );
}
