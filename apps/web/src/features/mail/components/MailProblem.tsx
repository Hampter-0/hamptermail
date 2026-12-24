import { Button } from "../../../components/ui/Button.js";
import { ApiError } from "../../../lib/api.js";

function problemText(error: unknown) {
  if (!(error instanceof ApiError)) {
    return "Could not load this. Check your connection.";
  }
  if (error.code === "WRONG_PASSWORD") {
    return "The mail server refused the saved password. An admin can enter it again under Settings, Mailboxes.";
  }
  if (error.code === "UNTRUSTED_CERTIFICATE") {
    return "The certificate of the mail server isn't trusted.";
  }
  if (error.code === "UNREACHABLE") {
    return "Could not reach the mail server.";
  }
  if (error.status === 404) {
    return "This isn't there anymore. It may have been moved or deleted.";
  }
  return "Could not load this. Try again.";
}

interface MailProblemProps {
  error: unknown;
  // When there's something better to say about it.
  text?: string;
  onRetry: () => void;
}

export function MailProblem({ error, text, onRetry }: MailProblemProps) {
  return (
    <div role="alert" className="flex flex-col items-center gap-4 px-6 py-16 text-center">
      <p className="max-w-sm text-sm text-text-muted">{text ?? problemText(error)}</p>
      <Button variant="secondary" size="sm" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}
