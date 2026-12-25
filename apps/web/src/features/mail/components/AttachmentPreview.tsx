import type { ReactNode } from "react";
import { Download } from "lucide-react";
import { buttonClasses } from "../../../components/ui/button-classes.js";
import { Dialog } from "../../../components/ui/Dialog.js";
import type { PreviewKind } from "../attachment-kind.js";
import { ImagePreview } from "./ImagePreview.js";
import { PdfPreview } from "./PdfPreview.js";
import { TextPreview } from "./TextPreview.js";

interface AttachmentPreviewProps {
  kind: PreviewKind;
  name: string;
  url: string;
  trigger: ReactNode;
}

function PreviewContent({ kind, name, url }: Omit<AttachmentPreviewProps, "trigger">) {
  if (kind === "image") {
    return <ImagePreview url={url} name={name} />;
  }
  if (kind === "pdf") {
    return <PdfPreview url={url} name={name} />;
  }
  return <TextPreview url={url} />;
}

export function AttachmentPreview({ kind, name, url, trigger }: AttachmentPreviewProps) {
  return (
    <Dialog
      title={name}
      titleBar
      trigger={trigger}
      className="h-[90dvh] max-h-[90dvh] max-w-5xl overflow-hidden"
      footer={
        <a href={url} download={name} className={buttonClasses({ variant: "secondary" })}>
          <Download /> Download
        </a>
      }
    >
      <PreviewContent kind={kind} name={name} url={url} />
    </Dialog>
  );
}
