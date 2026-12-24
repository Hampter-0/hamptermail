import type { Filter } from "@hamptermail/shared";
import { ArrowDown, ArrowUp } from "lucide-react";
import { Button } from "../../../components/ui/Button.js";
import { ConfirmDialog } from "../../../components/ui/ConfirmDialog.js";
import { IconButton } from "../../../components/ui/IconButton.js";
import { ListRow } from "../../../components/ui/ListRow.js";
import { Switch } from "../../../components/ui/Switch.js";
import { filterSummary } from "../filter-options.js";
import { filterErrorText } from "../filters.api.js";
import { FilterDialog } from "./FilterDialog.js";

interface FilterRowProps {
  filter: Filter;
  mailboxId: string;
  isFirst: boolean;
  isLast: boolean;
  pending: boolean;
  onSave: (filter: Filter) => Promise<void>;
  onToggle: (enabled: boolean) => void;
  onMove: (steps: 1 | -1) => void;
  onRemove: () => Promise<void>;
}

export function FilterRow({
  filter,
  mailboxId,
  isFirst,
  isLast,
  pending,
  onSave,
  onToggle,
  onMove,
  onRemove,
}: FilterRowProps) {
  const { name, enabled } = filter;
  return (
    <ListRow
      title={name}
      description={filterSummary(filter)}
      wrap
      actions={
        <>
          <IconButton
            label={`Move ${name} up`}
            icon={<ArrowUp />}
            disabled={pending || isFirst}
            onClick={() => {
              onMove(-1);
            }}
          />
          <IconButton
            label={`Move ${name} down`}
            icon={<ArrowDown />}
            disabled={pending || isLast}
            onClick={() => {
              onMove(1);
            }}
          />
          <FilterDialog
            filter={filter}
            mailboxId={mailboxId}
            onSave={onSave}
            trigger={
              <Button variant="ghost" size="sm" aria-label={`Edit ${name}`}>
                Edit
              </Button>
            }
          />
          <ConfirmDialog
            title={`Remove ${name}?`}
            description="Mail it already moved stays where it is."
            submitLabel="Remove filter"
            failureText={filterErrorText}
            onConfirm={onRemove}
            trigger={
              <Button variant="ghost" size="sm" aria-label={`Remove ${name}`}>
                Remove
              </Button>
            }
          />
          <Switch
            label={`Use ${name}`}
            hideLabel
            checked={enabled}
            disabled={pending}
            onChange={(event) => {
              onToggle(event.target.checked);
            }}
          />
        </>
      }
    />
  );
}
