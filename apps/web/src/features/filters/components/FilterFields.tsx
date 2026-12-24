import type { Filter, FilterAction, FilterCondition } from "@hamptermail/shared";
import { useState } from "react";
import { FormField } from "../../../components/ui/FormField.js";
import { Select } from "../../../components/ui/Select.js";
import { Switch } from "../../../components/ui/Switch.js";
import type { FieldErrors } from "../../../lib/form.js";
import { matchOptions } from "../filter-options.js";
import { useRows } from "../hooks/useRows.js";
import { ActionRow } from "./ActionRow.js";
import { ConditionRow } from "./ConditionRow.js";
import { RowList } from "./RowList.js";

interface FilterFieldsProps {
  mailboxId: string;
  start: Filter;
  errors: FieldErrors;
}

export function FilterFields({ mailboxId, start, errors }: FilterFieldsProps) {
  const [match, setMatch] = useState<string>(start.match);
  const conditions = useRows<FilterCondition>(start.conditions, {
    field: "from",
    operator: "contains",
    value: "",
  });
  const actions = useRows<FilterAction>(start.actions, { type: "markRead" });

  return (
    <>
      <FormField
        label="Name"
        name="name"
        defaultValue={start.name}
        autoComplete="off"
        error={errors.name}
      />
      <Select
        label="For"
        name="match"
        value={match}
        options={matchOptions}
        onChange={(event) => {
          setMatch(event.target.value);
        }}
      />
      {match !== "every" && (
        <RowList
          label="Conditions"
          addLabel="Add condition"
          error={errors.conditions}
          onAdd={conditions.add}
        >
          {conditions.rows.map(({ key, start: condition }) => (
            <ConditionRow
              key={key}
              start={condition}
              onRemove={() => {
                conditions.remove(key);
              }}
            />
          ))}
        </RowList>
      )}
      <RowList label="Do this" addLabel="Add action" error={errors.actions} onAdd={actions.add}>
        {actions.rows.map(({ key, start: action }) => (
          <ActionRow
            key={key}
            mailboxId={mailboxId}
            start={action}
            onRemove={() => {
              actions.remove(key);
            }}
          />
        ))}
      </RowList>
      <Switch
        name="stop"
        label="Skip the filters below"
        hint="Mail this filter handles doesn't go through the others anymore."
        defaultChecked={start.stop}
      />
    </>
  );
}
