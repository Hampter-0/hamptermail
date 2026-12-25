import { Button } from "../../../components/ui/Button.js";

interface LoadMoreButtonProps {
  disabled: boolean;
  onClick: () => void;
}

export function LoadMoreButton({ disabled, onClick }: LoadMoreButtonProps) {
  return (
    <div className="border-t border-border p-3">
      <Button variant="ghost" size="sm" className="w-full" disabled={disabled} onClick={onClick}>
        Load older messages
      </Button>
    </div>
  );
}
