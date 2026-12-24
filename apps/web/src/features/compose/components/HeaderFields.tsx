import type { MyMailbox } from "@hamptermail/shared";
import { useState } from "react";
import { Button } from "../../../components/ui/Button.js";
import type { ComposeFields } from "../compose-start.js";
import { AddressField } from "./AddressField.js";
import { HeaderField } from "./HeaderField.js";

interface HeaderFieldsProps {
  from: Pick<MyMailbox, "id" | "displayName" | "address">;
  fields: ComposeFields;
  onChange: (update: Partial<ComposeFields>) => void;
}

export function HeaderFields({ from, fields, onChange }: HeaderFieldsProps) {
  const [showCopies, setShowCopies] = useState(fields.cc !== "" || fields.bcc !== "");
  return (
    <div className="divide-y divide-border border-b border-border text-sm">
      <div className="flex items-center gap-3 py-2">
        <span className="w-14 shrink-0 text-text-muted">From</span>
        <span className="truncate">
          {from.displayName} &lt;{from.address}&gt;
        </span>
        {!showCopies && (
          <Button
            variant="ghost"
            size="sm"
            className="-my-1 ml-auto"
            onClick={() => {
              setShowCopies(true);
            }}
          >
            Cc, Bcc
          </Button>
        )}
      </div>
      <AddressField
        label="To"
        mailboxId={from.id}
        value={fields.to}
        autoFocus={fields.to === ""}
        onChange={(to) => {
          onChange({ to });
        }}
      />
      {showCopies && (
        <>
          <AddressField
            label="Cc"
            mailboxId={from.id}
            value={fields.cc}
            onChange={(cc) => {
              onChange({ cc });
            }}
          />
          <AddressField
            label="Bcc"
            mailboxId={from.id}
            value={fields.bcc}
            onChange={(bcc) => {
              onChange({ bcc });
            }}
          />
        </>
      )}
      <HeaderField
        label="Subject"
        value={fields.subject}
        onChange={(subject) => {
          onChange({ subject });
        }}
      />
    </div>
  );
}
