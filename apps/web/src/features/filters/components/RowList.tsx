import { Plus } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "../../../components/ui/Button.js";

interface RowListProps {
  label: string;
  addLabel: string;
  error?: string;
  onAdd: () => void;
  children: ReactNode;
}

export function RowList({ label, addLabel, error, onAdd, children }: RowListProps) {
  return (
    <fieldset className="space-y-2">
      <legend className="mb-2 text-sm font-medium text-text/90">{label}</legend>
      {children}
      {error && <p className="text-sm text-danger">{error}</p>}
      <Button variant="ghost" size="sm" onClick={onAdd}>
        <Plus />
        {addLabel}
      </Button>
    </fieldset>
  );
}
