import type { FilterAction } from "@hamptermail/shared";
import { Input } from "../../../components/ui/Input.js";
import { FolderSelect } from "./FolderSelect.js";

interface ActionTargetProps {
  mailboxId: string;
  type: FilterAction["type"];
  start: string;
}

export function ActionTarget({ mailboxId, type, start }: ActionTargetProps) {
  if (type === "move" || type === "copy") {
    return <FolderSelect mailboxId={mailboxId} start={start} />;
  }
  if (type === "forward") {
    return (
      <Input
        name="target"
        type="email"
        aria-label="Forward to"
        placeholder="someone@example.com"
        defaultValue={start}
        autoComplete="off"
      />
    );
  }
  // Keeps the rows lined up when the form is read.
  return <input type="hidden" name="target" value="" />;
}
