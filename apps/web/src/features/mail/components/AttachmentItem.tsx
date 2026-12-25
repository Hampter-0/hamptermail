import type { Attachment } from "@hamptermail/shared";
import { Download, Eye } from "lucide-react";
import { previewKind } from "../attachment-kind.js";
import { formatSize } from "../format.js";
import { AttachmentPreview } from "./AttachmentPreview.js";

function AttachmentLabel({ name, size }: Pick<Attachment, "name" | "size">) {
  return (
    <>
      <span className="truncate">{name}</span>
      <span className="shrink-0 text-xs text-text-muted">{formatSize(size)}</span>
    </>
  );
}

const BOX =
  "flex max-w-full items-center rounded-lg border border-border bg-panel text-sm transition-colors hover:border-text-muted/40 [&_svg]:size-4 [&_svg]:shrink-0";

export function AttachmentItem({ attachment, url }: { attachment: Attachment; url: string }) {
  const { name, size } = attachment;
  const kind = previewKind(attachment);
  if (!kind) {
    return (
      <a href={url} download={name} className={`${BOX} gap-2.5 px-3 py-2`}>
        <Download className="text-accent-soft" />
        <AttachmentLabel name={name} size={size} />
      </a>
    );
  }
  return (
    <div className={BOX}>
      <AttachmentPreview
        kind={kind}
        name={name}
        url={url}
        trigger={
          <button
            type="button"
            className="flex min-w-0 cursor-pointer items-center gap-2.5 py-2 pr-2 pl-3"
          >
            <Eye className="text-accent-soft" />
            <AttachmentLabel name={name} size={size} />
          </button>
        }
      />
      <a
        href={url}
        download={name}
        aria-label={`Download ${name}`}
        title="Download"
        className="border-l border-border px-2.5 py-2.5 text-text-muted transition-colors hover:text-text"
      >
        <Download />
      </a>
    </div>
  );
}
