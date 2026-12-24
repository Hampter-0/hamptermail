import type { Suggestion } from "@hamptermail/shared";
import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { completeAddress, isAddress, parseAddresses, typedAt } from "../addresses.js";
import { useSuggestions } from "../hooks/useSuggestions.js";
import { HeaderField } from "./HeaderField.js";
import { SuggestionList, suggestionId } from "./SuggestionList.js";

interface AddressFieldProps {
  label: string;
  mailboxId: string;
  value: string;
  autoFocus?: boolean;
  onChange: (value: string) => void;
}

export function AddressField({ label, mailboxId, value, autoFocus, onChange }: AddressFieldProps) {
  const listId = useId();
  const input = useRef<HTMLInputElement>(null);
  const nextCursor = useRef<number>(undefined);
  const [cursor, setCursor] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [moved, setMoved] = useState<number>();

  // Together with the new text, so it's right even if you keep typing.
  useLayoutEffect(() => {
    if (nextCursor.current !== undefined) {
      input.current?.setSelectionRange(nextCursor.current, nextCursor.current);
      nextCursor.current = undefined;
    }
  }, [value]);

  const { text } = typedAt(value, cursor);
  let search = "";
  if (isOpen) {
    search = text;
  }
  const { suggestions, forget } = useSuggestions(mailboxId, search);
  const present = parseAddresses(value).valid.map(({ address }) => address.toLowerCase());
  const shown = suggestions.filter(
    ({ address }) => address === text.toLowerCase() || !present.includes(address),
  );
  const isListOpen = isOpen && shown.length > 0;

  // Whoever typed a whole address probably means that one, not a longer one that looks like it.
  let activeIndex = 0;
  if (isAddress(text)) {
    activeIndex = -1;
  }
  activeIndex = Math.min(moved ?? activeIndex, shown.length - 1);

  function close() {
    setIsOpen(false);
    setMoved(undefined);
  }

  function pick(person: Suggestion) {
    const completed = completeAddress(value, cursor, person);
    onChange(completed.value);
    close();
    nextCursor.current = completed.cursor;
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (!isListOpen || event.ctrlKey || event.metaKey) {
      return;
    }
    const active = shown[activeIndex];
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setMoved((activeIndex + 1) % shown.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setMoved((Math.max(activeIndex, 0) - 1 + shown.length) % shown.length);
    } else if (event.key === "Escape") {
      close();
    } else if (active && !event.shiftKey && (event.key === "Enter" || event.key === "Tab")) {
      event.preventDefault();
      pick(active);
    }
  }

  let activeId: string | undefined;
  if (isListOpen && activeIndex >= 0) {
    activeId = suggestionId(listId, activeIndex);
  }

  return (
    <div className="relative">
      <HeaderField
        ref={input}
        label={label}
        value={value}
        autoFocus={autoFocus}
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={isListOpen}
        aria-controls={listId}
        aria-activedescendant={activeId}
        onChange={(next) => {
          onChange(next);
          setCursor(input.current?.selectionStart ?? next.length);
          setIsOpen(true);
          setMoved(undefined);
        }}
        onKeyDown={handleKeyDown}
        onBlur={close}
      />
      {isListOpen && (
        <SuggestionList
          id={listId}
          suggestions={shown}
          activeIndex={activeIndex}
          onPick={pick}
          onForget={(address) => void forget(address)}
        />
      )}
    </div>
  );
}
