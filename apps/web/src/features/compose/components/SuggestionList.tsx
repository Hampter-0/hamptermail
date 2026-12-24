import type { Suggestion } from "@hamptermail/shared";
import { X } from "lucide-react";
import { cn } from "../../../lib/cn.js";

interface SuggestionListProps {
  id: string;
  suggestions: Suggestion[];
  activeIndex: number;
  onPick: (suggestion: Suggestion) => void;
  onForget: (address: string) => void;
}

export function suggestionId(listId: string, index: number) {
  return `${listId}-${String(index)}`;
}

export function SuggestionList({
  id,
  suggestions,
  activeIndex,
  onPick,
  onForget,
}: SuggestionListProps) {
  return (
    <ul
      id={id}
      role="listbox"
      aria-label="Suggestions"
      // Keeps the cursor in the field.
      onMouseDown={(event) => {
        event.preventDefault();
      }}
      className="absolute inset-x-0 top-full z-20 max-h-72 overflow-y-auto rounded-lg border border-border bg-panel-raised p-1 shadow-xl shadow-black/40 sm:left-17"
    >
      {suggestions.map((suggestion, index) => {
        const { name, address, remembered } = suggestion;
        return (
          <li
            key={address}
            id={suggestionId(id, index)}
            role="option"
            aria-selected={index === activeIndex}
            onClick={() => {
              onPick(suggestion);
            }}
            className={cn(
              "flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 hover:bg-border/70",
              index === activeIndex && "bg-border/70",
            )}
          >
            <span className="min-w-0 flex-1 truncate">
              {name || address}
              {name && <span className="ml-2 text-text-muted">{address}</span>}
            </span>
            {remembered && (
              <button
                type="button"
                tabIndex={-1}
                aria-label={`Forget ${address}`}
                title="Forget this address"
                onClick={(event) => {
                  event.stopPropagation();
                  onForget(address);
                }}
                className="shrink-0 cursor-pointer text-text-muted hover:text-text [&_svg]:size-4"
              >
                <X />
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
