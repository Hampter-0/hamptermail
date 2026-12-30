import type { UpdateStatus } from "@hamptermail/shared";
import { NewVersion } from "./NewVersion.js";

export function UpdateSummary({ status }: { status: UpdateStatus }) {
  if (status.newer) {
    return <NewVersion version={status.newer} />;
  }
  if (!status.checkedAt) {
    return <p className="text-sm text-text-muted">Your server hasn't looked for updates yet.</p>;
  }
  return <p className="text-sm">You have the latest version.</p>;
}
