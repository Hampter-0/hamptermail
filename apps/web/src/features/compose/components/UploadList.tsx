import { Paperclip, X } from "lucide-react";
import { formatSize } from "../../mail/format.js";
import type { UploadItem } from "../hooks/useUploads.js";

function detailOf({ size, upload, failure }: UploadItem) {
  if (failure) {
    return failure;
  }
  if (!upload) {
    return "Uploading…";
  }
  return formatSize(size);
}

interface UploadListProps {
  items: UploadItem[];
  onRemove: (key: string) => void;
}

export function UploadList({ items, onRemove }: UploadListProps) {
  if (items.length === 0) {
    return null;
  }
  return (
    <ul aria-label="Attachments" className="flex flex-wrap gap-2">
      {items.map((item) => (
        <li
          key={item.key}
          className="flex max-w-full items-center gap-2.5 rounded-lg border border-border bg-panel py-1.5 pr-1.5 pl-3 text-sm"
        >
          <Paperclip className="size-4 shrink-0 text-accent-soft" />
          <span className="truncate">{item.name}</span>
          <span className="shrink-0 text-xs text-text-muted">{detailOf(item)}</span>
          <button
            type="button"
            aria-label={`Remove ${item.name}`}
            onClick={() => {
              onRemove(item.key);
            }}
            className="cursor-pointer rounded p-1 text-text-muted transition-colors hover:text-text"
          >
            <X className="size-3.5" />
          </button>
        </li>
      ))}
    </ul>
  );
}
