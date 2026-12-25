import { useEffect, useRef } from "react";
import { useFile } from "../hooks/useAttachmentFile.js";
import { PreviewStatus } from "./PreviewStatus.js";

// The server only sends files as downloads, so this gives the file an address the pdf reader can
// open. We decide the type ourselves, so it can't pretend to be a page.
export function PdfPreview({ url, name }: { url: string; name: string }) {
  const { data: file, isError } = useFile(url);
  const frame = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    if (!file || !frame.current) {
      return;
    }
    const address = URL.createObjectURL(new Blob([file], { type: "application/pdf" }));
    frame.current.src = address;
    return () => {
      URL.revokeObjectURL(address);
    };
  }, [file]);

  if (!file) {
    return <PreviewStatus isError={isError} />;
  }
  return <iframe ref={frame} title={name} className="min-h-0 w-full flex-1 rounded-lg bg-white" />;
}
