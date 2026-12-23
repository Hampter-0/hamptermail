import type { Attachment } from "@hamptermail/shared";
import { Download } from "lucide-react";
import { formatSize } from "../format.js";
import { attachmentUrl, type MessageLocation } from "../mail.api.js";

interface AttachmentListProps {
  location: MessageLocation;
  attachments: Attachment[];
}

export function AttachmentList({ location, attachments }: AttachmentListProps) {
  if (attachments.length === 0) {
    return null;
  }
  return (
    <ul aria-label="Attachments" className="flex flex-wrap gap-2">
      {attachments.map(({ part, name, size }) => (
        <li key={part} className="max-w-full">
          <a
            href={attachmentUrl(location, part)}
            download={name}
            className="flex items-center gap-2.5 rounded-lg border border-border bg-panel px-3 py-2 text-sm transition-colors hover:border-text-muted/40"
          >
            <Download className="size-4 shrink-0 text-accent-soft" />
            <span className="truncate">{name}</span>
            <span className="shrink-0 text-xs text-text-muted">{formatSize(size)}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}
