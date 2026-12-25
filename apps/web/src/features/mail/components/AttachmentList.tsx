import type { Attachment } from "@hamptermail/shared";
import { attachmentUrl, type MessageLocation } from "../mail.api.js";
import { AttachmentItem } from "./AttachmentItem.js";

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
      {attachments.map((attachment) => (
        <li key={attachment.part} className="max-w-full">
          <AttachmentItem attachment={attachment} url={attachmentUrl(location, attachment.part)} />
        </li>
      ))}
    </ul>
  );
}
