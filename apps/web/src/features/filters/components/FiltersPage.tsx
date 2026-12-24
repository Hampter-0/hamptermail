import type { Filter } from "@hamptermail/shared";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { List } from "../../../components/ui/List.js";
import { SettingsSection } from "../../../components/ui/SettingsSection.js";
import { moveFilter, withFilter } from "../filter-list.js";
import { useSaving } from "../hooks/useSaving.js";
import { FilterDialog } from "./FilterDialog.js";
import { FilterRow } from "./FilterRow.js";
import type { FilterPageProps } from "./MailboxFilters.js";

export function FiltersPage({ mailbox, current, save }: FilterPageProps) {
  const { pending, failure, run } = useSaving();
  const { filters } = current;
  const saveFilter = (filter: Filter) => save({ filters: withFilter(filters, filter) });

  return (
    <SettingsSection
      title="Filters"
      description="What happens to new mail, from top to bottom. For everyone in this mailbox."
      action={
        <FilterDialog
          mailboxId={mailbox.id}
          trigger={<Button size="sm">Add filter</Button>}
          onSave={saveFilter}
        />
      }
    >
      {failure && <Alert>{failure}</Alert>}
      <List label="Filters" empty="No filters yet.">
        {filters.map((filter, index) => (
          <FilterRow
            key={filter.id}
            filter={filter}
            mailboxId={mailbox.id}
            isFirst={index === 0}
            isLast={index === filters.length - 1}
            pending={pending}
            onSave={saveFilter}
            onToggle={(enabled) => {
              run(() => saveFilter({ ...filter, enabled }));
            }}
            onMove={(steps) => {
              run(() => save({ filters: moveFilter(filters, filter.id, steps) }));
            }}
            onRemove={() => save({ filters: filters.filter(({ id }) => id !== filter.id) })}
          />
        ))}
      </List>
    </SettingsSection>
  );
}
