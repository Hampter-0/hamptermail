import type { ConditionField, FilterCondition } from "@hamptermail/shared";
import { X } from "lucide-react";
import { useState } from "react";
import { IconButton } from "../../../components/ui/IconButton.js";
import { Input } from "../../../components/ui/Input.js";
import { Select } from "../../../components/ui/Select.js";
import { fieldOptions, operatorsFor } from "../filter-options.js";

interface ConditionRowProps {
  start: FilterCondition;
  onRemove: () => void;
}

export function ConditionRow({ start, onRemove }: ConditionRowProps) {
  const [field, setField] = useState<ConditionField>(start.field);
  const operators = operatorsFor(field);
  return (
    <div className="flex items-start gap-1">
      <div className="grid min-w-0 flex-1 grid-cols-2 gap-2 sm:grid-cols-3">
        <Select
          label="Where to look"
          hideLabel
          name="field"
          value={field}
          options={fieldOptions}
          onChange={(event) => {
            setField(event.target.value as ConditionField);
          }}
        />
        <Select
          // Starts over when the choices change.
          key={operators.length}
          label="How to compare"
          hideLabel
          name="operator"
          defaultValue={start.operator}
          options={operators}
        />
        <Input
          name="value"
          aria-label="What to look for"
          defaultValue={start.value}
          autoComplete="off"
          className="col-span-2 sm:col-span-1"
        />
      </div>
      <IconButton label="Remove condition" icon={<X />} className="mt-1" onClick={onRemove} />
    </div>
  );
}
