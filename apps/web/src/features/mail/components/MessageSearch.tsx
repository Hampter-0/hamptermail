import { Search } from "lucide-react";
import type { SubmitEvent } from "react";
import { Input } from "../../../components/ui/Input.js";
import { formValues } from "../../../lib/form.js";

interface MessageSearchProps {
  value: string;
  onSearch: (value: string) => void;
}

export function MessageSearch({ value, onSearch }: MessageSearchProps) {
  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    onSearch(String(formValues(event.currentTarget).search).trim());
  }

  return (
    <form role="search" className="relative" onSubmit={handleSubmit}>
      <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-text-muted" />
      <Input
        // Starts over when the search changes elsewhere, like with the back button.
        key={value}
        type="search"
        name="search"
        data-shortcut="/"
        aria-label="Search this folder"
        placeholder="Search this folder"
        defaultValue={value}
        className="h-9 pl-9"
        onChange={(event) => {
          // The little cross in the field empties it without submitting the form.
          if (value && event.target.value === "") {
            onSearch("");
          }
        }}
      />
    </form>
  );
}
