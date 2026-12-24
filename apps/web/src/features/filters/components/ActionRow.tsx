import type { FilterAction } from "@hamptermail/shared";
import { X } from "lucide-react";
import { useState } from "react";
import { IconButton } from "../../../components/ui/IconButton.js";
import { Select } from "../../../components/ui/Select.js";
import { actionOptions, actionTarget } from "../filter-options.js";
import { ActionTarget } from "./ActionTarget.js";

interface ActionRowProps {
  mailboxId: string;
  start: FilterAction;
  onRemove: () => void;
}

export function ActionRow({ mailboxId, start, onRemove }: ActionRowProps) {
  const [type, setType] = useState(start.type);
  return (
    <div className="flex items-start gap-1">
      <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-2">
        <Select
          label="Action"
          hideLabel
          name="action"
          value={type}
          options={actionOptions}
          onChange={(event) => {
            setType(event.target.value as FilterAction["type"]);
          }}
        />
        <ActionTarget mailboxId={mailboxId} type={type} start={actionTarget(start)} />
      </div>
      <IconButton label="Remove action" icon={<X />} className="mt-1" onClick={onRemove} />
    </div>
  );
}
