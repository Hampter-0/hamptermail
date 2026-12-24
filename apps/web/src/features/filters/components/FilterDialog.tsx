import { filterSchema, type Filter } from "@hamptermail/shared";
import { useState, type ReactNode } from "react";
import { FormDialog } from "../../../components/ui/FormDialog.js";
import { newFilter } from "../filter-list.js";
import { filterErrorText } from "../filters.api.js";
import { readFilterForm } from "../read-filter-form.js";
import { FilterFields } from "./FilterFields.js";

interface FilterDialogProps {
  mailboxId: string;
  // Leave out to add a new one.
  filter?: Filter;
  trigger: ReactNode;
  onSave: (filter: Filter) => Promise<void>;
}

export function FilterDialog({ mailboxId, filter, trigger, onSave }: FilterDialogProps) {
  const [empty, setEmpty] = useState(newFilter);
  const start = filter ?? empty;
  let title = "Add filter";
  if (filter) {
    title = `Edit ${filter.name}`;
  }

  async function save(input: Filter) {
    await onSave(input);
    // The next one needs an id of its own.
    setEmpty(newFilter());
  }

  return (
    <FormDialog
      title={title}
      trigger={trigger}
      submitLabel="Save"
      schema={filterSchema}
      readForm={(form) => readFilterForm(form, start)}
      onSave={save}
      failureText={filterErrorText}
    >
      {(errors) => <FilterFields mailboxId={mailboxId} start={start} errors={errors} />}
    </FormDialog>
  );
}
